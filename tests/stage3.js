const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
const { resolve, dirname } = require('node:path');
const { startServer, openApp } = require('./server.js');
const pause = ms => new Promise(done => setTimeout(done, ms));

const routes = [
  ['inicio', 'NutriNexo: apoio à nutrição clínica'],
  ['calculadoras', 'Calculadoras'],
  ['triagens', 'Triagem nutricional'],
  ['antropometrica', 'Avaliação antropométrica'],
  ['nutricional', 'Avaliação nutricional'],
  ['exames', 'Exames laboratoriais'],
  ['protocolos', 'Protocolos e diretrizes']
];

async function routeState(page) {
  return page.evaluate(() => ({
    hash: location.hash,
    title: document.title,
    active: [...document.querySelectorAll('.page.active')].map(page => page.id),
    current: document.querySelector('.top-nav [aria-current="page"]')?.dataset.page || '',
    focusedHeading: document.activeElement?.matches('.page.active h1') || false,
    hiddenPages: [...document.querySelectorAll('.page')].filter(page => page.classList.contains('active') === (page.getAttribute('aria-hidden') === 'true')).length
  }));
}

async function expectRoute(page, name, title) {
  await page.waitForFunction(expected => location.hash === `#${expected}`, {}, name);
  await page.waitForFunction(expected => document.querySelector('.page.active')?.id === `page-${expected}` && document.title === `NutriNexo — ${expected === 'inicio' ? 'Início' : ({ calculadoras: 'Calculadoras', triagens: 'Triagem nutricional', antropometrica: 'Avaliação antropométrica', nutricional: 'Avaliação nutricional', exames: 'Exames laboratoriais', protocolos: 'Protocolos e diretrizes' })[expected]}`, {}, name);
  const state = await routeState(page);
  assert.deepEqual(state.active, [`page-${name}`], `${name}: deve haver exatamente uma seção ativa`);
  assert.equal(state.current, name, `${name}: botão da navegação deve refletir a rota`);
  assert.equal(state.focusedHeading, true, `${name}: o foco deve ir ao título principal`);
  assert.equal(state.hiddenPages, 0, `${name}: estado de ocultação inconsistente`);
  assert.equal(state.title, `NutriNexo — ${name === 'inicio' ? 'Início' : title}`);
}

async function run() {
  const sourceArg = resolve(process.argv[2] || '.');
  const root = sourceArg.endsWith('.html') ? dirname(sourceArg) : sourceArg;
  const { server, baseURL } = await startServer(root);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    for (const [name, title] of routes) {
      const page = await browser.newPage();
      page.on('pageerror', error => { throw error; });
      await openApp(page, baseURL, `#${name}`);
      await expectRoute(page, name, title);
      await page.close();
    }

    const page = await browser.newPage();
    page.on('pageerror', error => { throw error; });
    await openApp(page, baseURL);
    await expectRoute(page, 'inicio', routes[0][1]);
    await page.click('.top-nav [data-page="calculadoras"]');
    await expectRoute(page, 'calculadoras', routes[1][1]);
    await page.click('.top-nav [data-page="triagens"]');
    await expectRoute(page, 'triagens', routes[2][1]);

    await page.evaluate(() => history.back());
    await page.waitForFunction(() => location.hash === '#calculadoras');
    await expectRoute(page, 'calculadoras', routes[1][1]);
    await page.evaluate(() => history.forward());
    await page.waitForFunction(() => location.hash === '#triagens');
    await expectRoute(page, 'triagens', routes[2][1]);

    // Hashes internos que não são seções não devem forçar outra rota.
    await openApp(page, baseURL, '#protocolos');
    await expectRoute(page, 'protocolos', routes[6][1]);
    await page.evaluate(() => { location.hash = '#evidence-area-diabetes'; });
    await page.waitForFunction(() => location.hash === '#evidence-area-diabetes');
    await pause(100);
    const anchorState = await routeState(page);
    assert.deepEqual(anchorState.active, ['page-protocolos']);
    assert.equal(anchorState.title, 'NutriNexo — Protocolos e diretrizes');

    await page.close();
    console.log('OK: sete links diretos, títulos, foco, seção ativa, histórico voltar/avançar e âncoras internas preservadas.');
  } finally {
    await browser.close();
    await new Promise(resolveServer => server.close(resolveServer));
  }
}

run().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
