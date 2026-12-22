const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');
const { AxePuppeteer } = require('@axe-core/puppeteer');
const { startServer, openApp } = require('./server.js');

const REQUIRED_TOPICS = [
  'Triagem nutricional',
  'Avaliação nutricional',
  'Terapia nutricional',
  'Necessidades calóricas, proteicas e hídricas',
  'Micronutrientes e outros cuidados',
];
const ALLOWED_PAGES = new Set(['calculadoras', 'triagens', 'antropometrica', 'nutricional', 'exames', 'protocolos']);
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

function checkMapping(root) {
  const mapping = JSON.parse(fs.readFileSync(path.join(root, 'data/cenarios.json'), 'utf8'));
  const evidence = JSON.parse(fs.readFileSync(path.join(root, 'data/evidencias.json'), 'utf8'));
  const itemIds = new Set(evidence.items.map(item => item.id));
  assert.equal(mapping.scenarios.length, 8, 'a matriz deve conter os oito cenários aprovados');
  assert.equal(new Set(mapping.scenarios.map(item => item.id)).size, mapping.scenarios.length, 'IDs de cenário duplicados');
  for (const scenario of mapping.scenarios) {
    assert(scenario.label && scenario.tools.length, `${scenario.id}: rótulo e ferramentas relacionados são obrigatórios`);
    assert.deepEqual(scenario.topics.map(topic => topic.title), REQUIRED_TOPICS, `${scenario.id}: tópicos clínicos obrigatórios ausentes ou fora de ordem`);
    for (const tool of scenario.tools) {
      assert(ALLOWED_PAGES.has(tool.page), `${scenario.id}: página de ferramenta inexistente: ${tool.page}`);
      assert(tool.heading && tool.label, `${scenario.id}: ferramenta sem título para localizar na interface`);
    }
    for (const topic of scenario.topics) {
      assert(topic.groups.length, `${scenario.id}/${topic.title}: sem grupos de conteúdo`);
      for (const group of topic.groups) {
        assert(group.label, `${scenario.id}/${topic.title}: grupo sem título`);
        assert(Array.isArray(group.evidenceIds), `${scenario.id}/${group.label}: IDs de evidência ausentes`);
        for (const id of group.evidenceIds) assert(itemIds.has(id), `${scenario.id}/${group.label}: ficha ${id} não existe`);
        if (!group.evidenceIds.length) assert.equal(group.pending, true, `${scenario.id}/${group.label}: lacuna clínica sem marcador de revisão`);
      }
    }
  }
  const script = fs.readFileSync(path.join(root, 'js/cenarios.js'), 'utf8');
  assert.doesNotMatch(script, /localStorage|sessionStorage|indexedDB|document\.cookie|sendBeacon/i, 'navegação por cenário não pode gravar nem enviar dados');
  const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
  assert(worker.includes("'./js/cenarios.js'"));
  assert(worker.includes("'./data/cenarios.json'"));
  assert(worker.includes("'./data/evidencias.json'"));
  return { mapping, evidence };
}

async function run() {
  const root = path.resolve(process.argv[2] || '.');
  const { mapping, evidence } = checkMapping(root);
  const { server, baseURL } = await startServer(root);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.setViewport({ width: 375, height: 844 });
    const requests = [];
    page.on('request', request => requests.push({ method: request.method(), url: request.url() }));
    await openApp(page, baseURL);
    await page.waitForFunction(() => window.__NUTRINEXO_SCENARIOS_READY__ === true, { timeout: 10000 });

    const home = await page.evaluate(() => ({
      scenarios: [...document.querySelectorAll('.scenario-card[data-scenario]')].map(card => card.dataset.scenario),
      needsCard: Boolean(document.querySelector('.needs-access')),
      hash: location.hash,
      text: document.querySelector('#page-inicio').innerText,
    }));
    assert.deepEqual(home.scenarios, mapping.scenarios.map(scenario => scenario.id));
    assert.equal(home.needsCard, true, 'calculadora de necessidades ausente no acesso rápido');
    assert.equal(home.hash, '#inicio', 'cenário não deve ser colocado no endereço');
    assert(!/8 cenários|\d+ fichas|tópico separado|complementam a navegação/i.test(home.text), 'a home deve permanecer sem avisos ou contadores desnecessários');

    await page.evaluate(() => {
      window.__storageWrites = 0;
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...args) { window.__storageWrites += 1; return original.apply(this, args); };
    });
    for (const scenario of mapping.scenarios) {
      await page.click(`.scenario-card[data-scenario="${scenario.id}"]`);
      await page.waitForFunction(id => document.querySelector('.scenario-view')?.dataset.loadedScenario === id, {}, scenario.id);
      const state = await page.evaluate(() => ({
        copyCount: document.querySelectorAll('.scenario-view [data-scenario-copy="true"]').length,
        pendingCount: document.querySelectorAll('.scenario-view .scenario-pending').length,
        topicTitles: [...document.querySelectorAll('.scenario-view .scenario-topic > h3')].map(node => node.textContent),
        homeContentHidden: [...document.querySelectorAll('#page-inicio > .heading-row, #page-inicio > .hero, #page-inicio > .section-title, #page-inicio > .home-routes, #page-inicio > .home-embedded')].every(node => node.hidden && node.getClientRects().length === 0),
        hash: location.hash,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      }));
      const expectedCopies = scenario.topics.flatMap(topic => topic.groups).reduce((sum, group) => sum + group.evidenceIds.length, 0);
      const expectedPending = scenario.topics.flatMap(topic => topic.groups).filter(group => group.pending || group.evidenceIds.length === 0).length;
      assert.equal(state.copyCount, expectedCopies, `${scenario.id}: quantidade de fichas exibidas não confere com a matriz`);
      assert.equal(state.pendingCount, expectedPending, `${scenario.id}: marcadores de revisão clínica incorretos`);
      assert.deepEqual(state.topicTitles, REQUIRED_TOPICS, `${scenario.id}: tópicos internos não aparecem na ordem aprovada`);
      assert.equal(state.homeContentHidden, true, `${scenario.id}: a home não deve permanecer visível junto ao tópico`);
      assert.equal(state.hash, '#inicio', `${scenario.id}: o cenário não pode ser gravado no endereço`);
      assert.equal(state.overflow, false, `${scenario.id}: conteúdo gera rolagem horizontal no celular`);
      await page.click('.scenario-back');
      await page.waitForFunction(() => document.querySelector('.scenario-view')?.hidden === true);
    }

    await page.click('.scenario-card[data-scenario="critical"]');
    await page.click('.scenario-tools button[data-target="scenario-target-triagens-nrs-2002"]');
    await page.waitForFunction(() => location.hash === '#triagens' && document.activeElement.id === 'scenario-target-triagens-nrs-2002', { timeout: 10000 });
    await page.evaluate(() => { location.hash = '#inicio'; });
    await page.waitForFunction(() => location.hash === '#inicio' && document.querySelector('.scenario-card[data-scenario="critical"]') && !document.querySelector('.scenario-card[data-scenario="critical"]').hidden);
    await page.click('.needs-access');
    await page.waitForFunction(() => location.hash === '#calculadoras' && document.activeElement.id === 'needs-calculator-title', { timeout: 10000 });

    const externalEffects = await page.evaluate(() => ({ writes: window.__storageWrites, hash: location.hash }));
    assert.equal(externalEffects.writes, 0, 'nenhuma preferência ou dado deve ser gravado');
    assert.equal(externalEffects.hash, '#calculadoras');
    assert(requests.every(item => item.method === 'GET'), 'a navegação só pode requisitar conteúdo estático');
    assert(!requests.some(item => /\?(?:.*(?:weight|peso|patient|paciente|record|prontuario)=)/i.test(item.url)), 'nenhum dado de paciente pode entrar na URL');

    await page.evaluate(() => { location.hash = '#inicio'; });
    await page.waitForFunction(() => location.hash === '#inicio');
    await page.setViewport({ width: 1440, height: 900 });
    const homeAxe = await new AxePuppeteer(page).withTags(AXE_TAGS).analyze();
    assert.deepEqual(homeAxe.violations.map(issue => issue.id), [], `axe: falhas na home: ${homeAxe.violations.map(issue => issue.id).join(', ')}`);
    await page.click('.scenario-card[data-scenario="critical"]');
    await page.waitForFunction(() => document.querySelector('.scenario-view')?.dataset.loadedScenario === 'critical');
    const detailAxe = await new AxePuppeteer(page).withTags(AXE_TAGS).analyze();
    assert.deepEqual(detailAxe.violations.map(issue => issue.id), [], `axe: falhas no tópico: ${detailAxe.violations.map(issue => issue.id).join(', ')}`);
    await page.close();
    console.log(`OK: mapeamento dos cenários, fichas vinculadas, marcadores de revisão, navegação às ferramentas e calculadora, privacidade, responsividade móvel e axe (${mapping.scenarios.length} cenários; ${evidence.items.length} fichas).`);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
