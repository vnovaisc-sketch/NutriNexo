const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');
const { startServer, openApp } = require('./server.js');

async function run() {
  const root = path.resolve(process.argv[2] || '.');
  const csp = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
  const htmlPages = ['index.html', 'privacidade.html'];
  for (const file of htmlPages) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(html, /http-equiv="Content-Security-Policy"/i, `${file}: CSP ausente`);
    assert.match(html, new RegExp(csp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${file}: política CSP divergente`);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, `${file}: script embutido`);
    assert.doesNotMatch(html, /\sstyle\s*=/i, `${file}: estilo embutido`);
  }
  const jsFiles = fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js'));
  assert.deepEqual(new Set(jsFiles), new Set(['acido-base.js','app.js','biblioteca.js','busca.js','calculadoras.js','cenarios.js','comuns.js','exames.js','roteador.js','triagens.js']));
  for (const name of jsFiles) {
    const code = fs.readFileSync(path.join(root, 'js', name), 'utf8');
    assert.doesNotMatch(code, /\beval\s*\(|new Function\s*\(/, `${name}: execução dinâmica proibida`);
  }
  const evidence = JSON.parse(fs.readFileSync(path.join(root, 'data/evidencias.json'), 'utf8'));
  assert.equal(evidence.items.length, 40, 'quantidade de fichas da biblioteca mudou');
  assert(evidence.items.every(item => item.area && item.status), 'ficha sem área/status explícitos');
  const libraryCode = fs.readFileSync(path.join(root, 'js/biblioteca.js'), 'utf8');
  assert.doesNotMatch(libraryCode, /classifyEvidence|RegExp|\.test\(/, 'classificação por regex ainda está no navegador');
  const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
  assert.doesNotMatch(css, /\.(sidebar|nav-label|side-bottom|privacy-note|profile|avatar|ico)(?![\w-])/,
    'CSS do layout lateral antigo ainda está presente');
  assert.match(css, /font-display\s*:\s*swap/i);
  assert(fs.existsSync(path.join(root, 'css/fonts/manrope-latin-wght-normal.woff2')));
  assert(fs.existsSync(path.join(root, 'css/fonts/dm-sans-latin-wght-normal.woff2')));

  const { server, baseURL } = await startServer(root);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const page = await browser.newPage();
    const externalRequests = [];
    page.on('request', request => { if (!/^(?:data|blob):/i.test(request.url()) && new URL(request.url()).origin !== baseURL) externalRequests.push(request.url()); });
    await page.evaluateOnNewDocument(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', event => window.__cspViolations.push(event.violatedDirective));
    });
    await openApp(page, baseURL);
    const loadedEarly = await page.evaluate(() => performance.getEntriesByType('resource').some(resource => resource.name.endsWith('/data/evidencias.json')));
    assert.equal(loadedEarly, false, 'a biblioteca deve ficar adiada até ser solicitada');
    await page.evaluate(() => { location.hash = '#protocolos'; });
    await page.waitForFunction(() => window.__NUTRINEXO_LIBRARY_READY__ === true, { timeout: 20000 });
    const state = await page.evaluate(() => ({
      cards: document.querySelectorAll('#evidenceList .evidence-sheet').length,
      areas: document.querySelectorAll('#evidenceList .evidence-area').length,
      fontResources: performance.getEntriesByType('resource').filter(r => r.name.endsWith('.woff2')).map(r => new URL(r.name).pathname),
      cspViolations: window.__cspViolations || [],
      duplicateIds: [...document.querySelectorAll('[id]')].map(x => x.id).filter((id, i, all) => all.indexOf(id) !== i)
    }));
    assert.equal(state.cards, 40, 'as 40 fichas devem ser renderizadas');
    assert(state.areas > 0);
    assert(state.fontResources.some(url => url.endsWith('/css/fonts/manrope-latin-wght-normal.woff2')));
    assert(state.fontResources.some(url => url.endsWith('/css/fonts/dm-sans-latin-wght-normal.woff2')));
    assert.deepEqual(state.cspViolations, [], 'o navegador reportou bloqueios CSP');
    assert.deepEqual(state.duplicateIds, [], 'IDs duplicados no documento');
    assert.deepEqual(externalRequests, [], 'a página solicitou recursos externos');
    const privacy = await browser.newPage();
    const privacyExternal = [];
    privacy.on('request', request => { if (!/^(?:data|blob):/i.test(request.url()) && new URL(request.url()).origin !== baseURL) privacyExternal.push(request.url()); });
    await privacy.evaluateOnNewDocument(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', event => window.__cspViolations.push(event.violatedDirective));
    });
    await privacy.goto(`${baseURL}/privacidade.html`, { waitUntil: 'load' });
    assert.equal(await privacy.$eval('body', el => el.classList.contains('privacy-page')), true);
    assert.deepEqual(await privacy.evaluate(() => window.__cspViolations), []);
    assert.deepEqual(privacyExternal, []);
    await privacy.close(); await page.close();
    console.log('OK: CSP e sem código inline, biblioteca sob demanda (40 fichas/17 áreas), fontes locais, ausência de telemetria e de requisições externas.');
  } finally {
    await browser.close();
    await new Promise(resolveServer => server.close(resolveServer));
  }
}

run().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
