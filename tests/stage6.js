const assert = require('node:assert/strict');
const path = require('node:path');
const puppeteer = require('puppeteer');
const { AxePuppeteer } = require('@axe-core/puppeteer');
const { startServer, openApp } = require('./server.js');

const routes = ['inicio','calculadoras','triagens','antropometrica','nutricional','exames','protocolos'];
const axeTags = ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'];

async function run() {
  const root = path.resolve(process.argv[2] || '.');
  const { server, baseURL } = await startServer(root);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-setuid-sandbox'] });
  const violations = [];
  try {
    for (const width of [375,1440]) {
      const page = await browser.newPage();
      await page.setViewport({ width, height: 900 });
      for (const route of routes) {
        await openApp(page, baseURL, `#${route}`);
        if (route === 'protocolos') {
          await page.waitForFunction(() => window.__NUTRINEXO_LIBRARY_READY__ === true, { timeout: 20000 });
          const count = await page.evaluate(() => document.querySelectorAll('#evidenceList .evidence-sheet').length);
          assert.equal(count, 40, 'a biblioteca deve disponibilizar todas as 40 fichas após abrir a seção');
        }
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(async () => {
          await Promise.all(
            document.getAnimations().map(animation =>
              animation.finished.catch(() => {})
            )
          );
        });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
        if (width === 375) assert.equal(overflow, false, `${route}: a página não deve gerar rolagem horizontal`);
        const result = await new AxePuppeteer(page).withTags(axeTags).analyze();
        for (const issue of result.violations) violations.push({ width, route, id: issue.id, impact: issue.impact, nodes: issue.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) });
      }
      for (const file of ['privacidade.html','404.html']) {
        await page.goto(`${baseURL}/${file}`, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const result = await new AxePuppeteer(page).withTags(axeTags).analyze();
        for (const issue of result.violations) violations.push({ width, route: file, id: issue.id, impact: issue.impact, nodes: issue.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) });
      }
      await page.close();
    }

    const keyboardPage = await browser.newPage();
    await keyboardPage.setViewport({ width: 375, height: 844 });
    await openApp(keyboardPage, baseURL);
    await keyboardPage.focus('.top-nav button');
    await keyboardPage.keyboard.down('Shift');
    await keyboardPage.keyboard.press('Tab');
    await keyboardPage.keyboard.up('Shift');
    assert.equal(await keyboardPage.evaluate(() => document.activeElement.matches('.skip-link')), true, 'o link para pular ao conteúdo deve ser alcançável pelo teclado antes da navegação');
    assert.equal(await keyboardPage.evaluate(() => document.activeElement.getBoundingClientRect().top >= 0), true, 'o link de salto deve ficar visível quando recebe foco');
    await keyboardPage.keyboard.press('Enter');
    assert.equal(await keyboardPage.evaluate(() => document.activeElement.id), 'main-content', 'o link de salto deve levar ao conteúdo principal');

    await keyboardPage.focus('#globalSearch');
    await keyboardPage.keyboard.type('BRASPEN');
    await keyboardPage.waitForFunction(() => document.querySelectorAll('#globalSearchResults button').length > 0, { timeout: 20000 });
    await keyboardPage.keyboard.press('ArrowDown');
    assert.equal(await keyboardPage.evaluate(() => document.activeElement.matches('#globalSearchResults button')), true, 'seta para baixo deve mover o foco aos resultados da busca');
    await keyboardPage.keyboard.press('Enter');
    await keyboardPage.waitForFunction(() => location.hash === '#protocolos' && document.activeElement.closest('.evidence-sheet'), { timeout: 5000 });
    await keyboardPage.close();

    if (violations.length) {
      console.error(JSON.stringify(violations, null, 2));
      throw new Error(`${violations.length} ocorrências de acessibilidade encontradas`);
    }
    console.log('OK: axe sem violações WCAG 2.2 AA/best-practice em sete seções e duas páginas, em 375/1440 px; navegação por teclado, busca e ausência de overflow móvel verificadas.');
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

run().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
