const assert = require('node:assert/strict');
const puppeteer = require('puppeteer');
const { resolve, dirname } = require('node:path');
const { startServer, openApp } = require('./server.js');

async function setValue(page, id, value) {
  await page.$eval(`#${id}`, (el, next) => {
    el.value = next;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

async function run() {
  const sourceArg = resolve(process.argv[2] || '.');
  const root = sourceArg.endsWith('.html') ? dirname(sourceArg) : sourceArg;
  const { server, baseURL } = await startServer(root);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  page.on('pageerror', error => { throw error; });
  try {
    await openApp(page, baseURL);
    await page.click('.top-nav [data-page="calculadoras"]');

    // A hidratação vazia não bloqueia energia/proteína e é mostrada como não calculada.
    await setValue(page, 'peso', '70');
    await setValue(page, 'fator', '25');
    await setValue(page, 'prot', '1.2');
    await setValue(page, 'waterFactor', '');
    await page.click('#calcNeeds');
    const needs = await page.evaluate(() => ({
      kcal: document.querySelector('#needsKcal').textContent,
      protein: document.querySelector('#needsProtein').textContent,
      water: document.querySelector('#needsWater').textContent,
      detail: document.querySelector('#needsDetail').textContent
    }));
    assert.match(needs.kcal, /1\.750\s+kcal\/dia/);
    assert.match(needs.protein, /84\s+g\/dia/);
    assert.equal(needs.water, '—');
    assert.match(needs.detail, /hidratação não calculada: fator hídrico não informado/i);

    // A busca global deve alcançar as ferramentas que eram cartões div, incluindo IMC e gasometria.
    await page.$eval('#globalSearch', el => { el.value = 'peso escolhido,'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    let results = await page.$$eval('#globalSearchResults button', buttons => buttons.map(b => b.innerText));
    assert(results.some(text => /Peso escolhido, altura escolhida e IMC/i.test(text)), 'busca não localizou o cartão de IMC');
    await page.$eval('#globalSearch', el => { el.value = 'revisão estruturada da gasometria'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    results = await page.$$eval('#globalSearchResults button', buttons => buttons.map(b => b.innerText));
    assert(results.some(text => /gasometria/i.test(text)), 'busca não localizou o cartão de ácido-base');

    // Impressão atua sobre o resultado atual e não escreve HTML em outra janela.
    await page.evaluate(() => { window.print = () => { window.__printCalled = true; }; });
    await page.click('#needsResult .result-actions button:last-child');
    const printed = await page.evaluate(() => ({
      called: window.__printCalled === true,
      target: document.querySelector('#needsResult').classList.contains('print-target'),
      body: document.body.classList.contains('printing'),
      writes: document.documentElement.innerHTML.includes('document.write(')
    }));
    assert.equal(printed.called, true, 'window.print não foi chamado');
    assert.equal(printed.target, true, 'resultado não foi selecionado para impressão');
    assert.equal(printed.body, true, 'estilo de impressão não foi ativado');
    assert.equal(printed.writes, false, 'document.write ainda está presente');

    // Cartões de acesso usam links nativos e preservam a navegação interna.
    const cards = await page.$$eval('.home-routes a[data-go]', els => els.map(a => ({ href: a.getAttribute('href'), target: a.dataset.go })));
    assert(cards.length >= 4, 'cartões acessíveis de navegação ausentes');
    assert(cards.every(card => card.href === `#${card.target}`), 'cartão sem destino navegável');

    console.log('OK: fator hídrico opcional, busca de cartões div, impressão sem document.write e links de navegação.');
  } finally {
    await browser.close();
    await new Promise(resolveServer => server.close(resolveServer));
  }
}

run().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
