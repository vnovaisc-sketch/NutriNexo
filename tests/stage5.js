const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');
const { startServer, openApp } = require('./server.js');

const SITE = 'https://vnovaisc-sketch.github.io/http-vnovaisc-sketch.github.io-/';
const routes = ['inicio','calculadoras','triagens','antropometrica','nutricional','exames','protocolos'];

async function run() {
  const root = path.resolve(process.argv[2] || '.');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.lang, 'pt-BR');
  assert.equal(new URL(manifest.start_url, SITE).href, SITE);
  assert.equal(new URL(manifest.scope, SITE).href, SITE);
  assert.equal(manifest.icons.length, 3);
  for (const icon of manifest.icons) {
    assert(icon.src.startsWith('./'), `ícone precisa usar caminho relativo: ${icon.src}`);
    const file = fs.readFileSync(path.join(root, icon.src.slice(2)));
    assert.equal(file.toString('hex', 0, 8), '89504e470d0a1a0a', `${icon.src} precisa ser PNG`);
    const width = file.readUInt32BE(16);
    const height = file.readUInt32BE(20);
    const expected = Number(icon.sizes.split('x')[0]);
    assert.deepEqual([width,height], [expected,expected], `${icon.src}: dimensão incorreta`);
  }

  const htmlFiles = ['index.html','privacidade.html','404.html'];
  for (const file of htmlFiles) {
    const html = fs.readFileSync(path.join(root,file),'utf8');
    assert.match(html, /http-equiv="Content-Security-Policy"/i, `${file}: CSP ausente`);
    assert.match(html, /name="description"/i, `${file}: descrição ausente`);
    assert.match(html, /property="og:title"/i, `${file}: Open Graph ausente`);
    assert.match(html, /name="twitter:card"/i, `${file}: Twitter Card ausente`);
    const attrs = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match=>match[1]);
    for (const ref of attrs) {
      if (/^(?:https?:|mailto:|tel:|#|data:)/i.test(ref)) continue;
      assert(!ref.startsWith('/'), `${file}: caminho local absoluto proibido: ${ref}`);
      assert(!ref.split(/[?#]/,1)[0].split('/').includes('..'), `${file}: caminho fora da subpasta: ${ref}`);
      const resolved = new URL(ref, SITE);
      assert(resolved.pathname.startsWith(new URL(SITE).pathname), `${file}: recurso escapou da subpasta: ${ref}`);
    }
  }
  assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'), /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(fs.readFileSync(path.join(root,'404.html'),'utf8'), /href="\.\/index\.html#inicio"/);

  const canonicalIndex = fs.readFileSync(path.join(root,'index.html'),'utf8');
  const canonicalPrivacy = fs.readFileSync(path.join(root,'privacidade.html'),'utf8');
  assert(canonicalIndex.includes(`<link rel="canonical" href="${SITE}">`));
  assert(canonicalPrivacy.includes(`<link rel="canonical" href="${SITE}privacidade.html">`));
  const sitemap = fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  assert.deepEqual(locations,[SITE,`${SITE}privacidade.html`]);
  assert(locations.every(url=>url.startsWith('https://')));
  assert(fs.readFileSync(path.join(root,'robots.txt'),'utf8').includes(`Sitemap: ${SITE}sitemap.xml`));
  const sw = fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
  assert.match(sw,/nutrinexo-static-v\d+\.\d+\.\d+/);
  assert.match(sw,/new URL\(relativePath, self\.registration\.scope\)/);
  assert.doesNotMatch(sw,/localStorage|sessionStorage|document\.cookie|indexedDB/i);
  const proposal=fs.readFileSync(path.join(root,'docs/seo-urls.md'),'utf8');
  assert.equal((proposal.match(/^\|\s*\d{2}\s*\|/gm)||[]).length,40,'a proposta precisa conter as 40 fichas');
  assert.match(proposal,/Planejamento apenas/);

  const {server,baseURL}=await startServer(root);
  const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-setuid-sandbox']});
  try {
    const page=await browser.newPage();
    page.on('pageerror',error=>{throw error;});
    await openApp(page,baseURL);
    await page.waitForSelector('link[rel="manifest"]');
    await page.evaluate(()=>navigator.serviceWorker?.ready);
    await page.waitForFunction(()=>navigator.serviceWorker?.controller || document.readyState==='complete',{timeout:10000});
    for(const route of routes){
      await page.evaluate(name=>{location.hash=`#${name}`},route);
      await page.waitForFunction(name=>location.hash===`#${name}`&&document.querySelector('meta[name="description"]')?.content?.length>40,{},route);
      const state=await page.evaluate(()=>({title:document.title,description:document.querySelector('meta[name="description"]').content,og:document.querySelector('meta[property="og:description"]').content,twitter:document.querySelector('meta[name="twitter:description"]').content}));
      assert(state.title.includes('NutriNexo'));
      assert(state.description.length>40);
      assert.equal(state.og,state.description);
      assert.equal(state.twitter,state.description);
    }
    await page.reload({waitUntil:'load'});
    await page.evaluate(()=>navigator.serviceWorker.ready);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{timeout:10000});
    await page.setOfflineMode(true);
    const offline=await page.evaluate(async()=>{
      const [css,privacy]=await Promise.all([fetch('./css/style.css'),fetch('./privacidade.html')]);
      return {css:css.status,cssText:(await css.text()).includes('@font-face'),privacy:privacy.status,privacyText:(await privacy.text()).includes('O que acontece com o que você digita')};
    });
    assert.equal(offline.css,200); assert.equal(offline.cssText,true);
    assert.equal(offline.privacy,200); assert.equal(offline.privacyText,true);
    await page.setOfflineMode(false);
    await page.close();

    const mount='/http-vnovaisc-sketch.github.io-/';
    const mounted=await startServer(root,mount);
    const subPage=await browser.newPage();
    try {
      await subPage.goto(`${mounted.baseURL}${mount}index.html`,{waitUntil:'load'});
      await subPage.waitForFunction(()=>window.__NUTRINEXO_READY__===true,{timeout:10000});
      await subPage.evaluate(()=>navigator.serviceWorker.ready);
      await subPage.reload({waitUntil:'load'});
      await subPage.waitForFunction(()=>!!navigator.serviceWorker.controller,{timeout:10000});
      await subPage.setOfflineMode(true);
      const subpathOffline=await subPage.evaluate(async()=>{
        const [manifest,css]=await Promise.all([fetch('./manifest.webmanifest'),fetch('./css/style.css')]);
        return {manifest:manifest.status,manifestText:(await manifest.text()).includes('"scope": "./"'),css:css.status};
      });
      assert.deepEqual(subpathOffline,{manifest:200,manifestText:true,css:200});
      await subPage.setOfflineMode(false);
    } finally {
      await subPage.close();
      await new Promise(done=>mounted.server.close(done));
    }
    console.log('OK: PWA e ícones, caminhos relativos e cache offline na subpasta do Pages, metadados, sitemap/robots e 40 URLs planejadas.');
  } finally {
    await browser.close();
    await new Promise(done=>server.close(done));
  }
}

run().catch(error=>{console.error(error.stack||error);process.exitCode=1;});
