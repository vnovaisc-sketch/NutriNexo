const puppeteer = require('puppeteer');
const { resolve, dirname, join } = require('node:path');
const { startServer, openApp } = require('./server.js');
const pause = ms => new Promise(done => setTimeout(done, ms));

const resultIds = {
  calcNeeds: 'needsResult', calcWeightEstimate: 'weResult', calcChumlea: 'wcResult',
  calcDryHep: 'dhResult', calcIdeal: 'piResult', calcAmp: 'ampResult', calcHeight: 'htResult',
  calcRabito: 'rhResult', calcRabito2: 'rbResult', calcSpan: 'spanResult', calcNrs: 'nrsResult',
  calcMnutric: 'mnResult', calcSofa: 'sfResult', calcApache: 'apResult', calcMust: 'mustResult',
  calcSf: 'mnaSfResult', calcBmi: 'bmiResult', calcCb: 'cbResult', calcCp: 'cpResult',
  calcLossEvidence: 'leResult', calcGlim: 'glimResult', calcAsg: 'asgResult', calcPpg: 'ppgResult',
  calcMnaFull: 'mnaFullResult', analyzeAcidBase: 'acidBaseResult'
};

const cases = [
  ['calcNeeds', { peso: '70', fator: '25', prot: '1.2', waterFactor: '35' }],
  ['calcWeightEstimate', { wSex: 'm', wAge: '45', wRace: 'white', wKnee: '50', wArm: '30' }],
  ['calcChumlea', { wcSex: 'm', wcAge: '85', wcArm: '30', wcCalf: '32', wcKnee: '50', wcSkin: '10', wcComp: 'nao' }],
  ['calcDryHep', { dryHepWeight: '70', dryHepAsc: '10', dryHepEd: 'sim' }],
  ['calcIdeal', { piSex: 'm', piAge: '60', piHeight: '1.7', piWeight: '70' }],
  ['calcAmp', { ampWeight: '70', ampHeight: '1.7', ampParts: ['0.7'] }],
  ['calcHeight', { htSex: 'm', htAge: '65', htKnee: '52' }],
  ['calcRabito', { rhSex: 'm', rhAge: '70', rhSemi: '80' }],
  ['calcRabito2', { rbSex: 'm', rbAge: '40', rbArm: '35', rbSemi: '80' }],
  ['calcSpan', { fullSpan: '170' }],
  ['calcNrs', { nrsAge: '45', nrs2: 'nao', nrs3: 'nao', nrs4: 'nao', nrsNut: '0', nrsDis: '0', nrs1: 'nao' }],
  ['calcMnutric', { mnAge: '55', mnApache: '20', mnSofa: '8', mnCom: '0', mnTime: '0' }],
  ['calcSofa', { sfPaO2: '80', sfFiO2: '21', sfSupport: 'no', sfPlatelets: '200', sfGcs: '15', sfBilirubin: '0.8', sfMap: '85', sfVaso: 'none', sfCreatinine: '0.8', sfUop: '' }],
  ['calcApache', { apAge: '40', apTemp: '37', apMap: '85', apHr: '80', apRr: '16', apFio2: '21', apPaO2: '90', apPh: '7.4', apNa: '140', apK: '4', apCr: '1', apArf: 'no', apHct: '40', apWbc: '10', apGcs: '15', apChronic: 'no', apSurgery: 'nonoperative' }],
  ['calcMust', { mustBmi: '22', mustLoss: '0', mustAcute: 'nao' }],
  ['calcSf', { sfAge: '70', sfConfirm: 'nao', sfA: '2', sfB: '3', sfC: '2', sfD: '2', sfE: '2', sfMode: 'bmi', sfBmi: '24' }],
  ['calcBmi', { bmiWeight: '70', bmiHeight: '1.7' }],
  ['calcCb', { cbSex: 'm', cbAge: '30', cbVal: '34', cbUse: 'raw' }],
  ['calcCp', { cpSex: 'm', cpVal: '35', cpAdj: 'nao' }],
  ['calcLossEvidence', { lossUsual: '70', lossNow: '65', lossPeriod: '3m', lossIntent: 'Não intencional' }],
  ['calcGlim', { glScreen: 'risk', glAge: '70', glPop: 'nonasia', glUsual: '70', glCurrent: '65', glMonths: '3', glHeight: '1.7', glMuscle: 'no', glMuscleMethod: 'Método sintético', glIntake: 'yes', glIntakeDetail: 'Dado sintético', glInflam: 'yes' }],
  ['calcAsg', { asgWeight: 'Dado sintético', asgIntake: 'Dado sintético', asgGi: 'Dado sintético', asgFunction: 'Dado sintético', asgDisease: 'Dado sintético', asgExam: 'Dado sintético', asgFluid: 'no', asgClass: 'B', asgReason: 'Caso de teste sintético' }],
  ['calcPpg', { ppgCurrent: '68', ppgHeight: '170', ppgMonth: '70', ppgTwoWeeks: '0', ppgMonthIntake: '0', ppgCurrentIntake: '1', ppgSymptoms: ['0'], ppgFunction: '0', ppgAge: '50', ppgStage: '', ppgFever: '0', ppgFeverDuration: '0', ppgSteroid: '0', ppgMTemp: '0', ppgMClav: '0', ppgMShoulder: '0', ppgMHands: '0', ppgMScapula: '0', ppgMThigh: '0', ppgMCalf: '0', ppgMuscle: '0', ppgFPeriorbital: '0', ppgFTriceps: '0', ppgFRibs: '0', ppgFat: '0', ppgHydration: '0', ppgAnkle: '0', ppgSacral: '0', ppgExam: '0', ppgCategory: 'A', ppgJustification: 'Caso de teste sintético' }],
  ['calcMnaFull', { mnaFullAge: '70', mnaA: '2', mnaB: '3', mnaC: '2', mnaD: '2', mnaE: '2', mnaBmi: '24' }],
  ['analyzeAcidBase', { abPh: '7.25', abPco2: '30', abHco3: '14', abCourse: 'unknown' }]
];

const parserFixture = `Coleta confirmada: 10/12/2026 08:00
UREIA
RESULTADO: 56 mg/dL
CREATININA
RESULTADO: 1,18 mg/dL
FOSFATASE ALCALINA
RESULTADO: 171 U/L
GAMA-GLUTAMILTRANSFERASE (GGT)
RESULTADO: 42 U/L
HEMOGRAMA
Leucócitos: 7,8 × 10^3/µL
Hemoglobina: 12,3 g/dL
Plaquetas: 210 × 10^3/µL
GASOMETRIA VENOSA
pH: 7,36; pCO2: 42 mmHg; HCO3: 24 mmol/L
TEMPO DE PROTROMBINA
Paciente: 13,3 segundos
RNI: 1,11
CLORETO
RESULTADO: 100 mmol/L
BILIRRUBINAS
Bilirrubina total: 0,7 mg/dL
Bilirrubina direta: 0,5 mg/dL
Bilirrubina indireta: 0,2 mg/dL
AMILASE
RESULTADO: 60 U/L
LIPASE
RESULTADO: 35 U/L`;

async function applyValues(page, values) {
  for (const [id, value] of Object.entries(values)) {
    if (id === 'nrs1') {
      await page.$eval(`input[name="nrs1"][value="${value}"]`, el => el.click());
      continue;
    }
    const element = await page.$(`#${id}`);
    if (!element) throw new Error(`Campo ausente no protótipo: ${id}`);
    const tag = await page.evaluate(el => el.tagName.toLowerCase(), element);
    const type = await page.evaluate(el => el.type, element);
    if (Array.isArray(value)) {
      await page.$eval(`#${id}`, (el, selected) => {
        [...el.options].forEach(option => { option.selected = selected.includes(option.value); });
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, value);
    } else if (tag === 'select') {
      await page.select(`#${id}`, value);
    } else {
      await page.$eval(`#${id}`, (el, next) => {
        el.value = next;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, value);
    }
    if (id === 'apFio2' || id === 'sfVaso' || id === 'sfMode') await pause(30);
  }
}

async function runCase(browser, baseURL, id, values) {
  const page = await browser.newPage();
  page.on('pageerror', error => { throw error; });
  await openApp(page, baseURL);
  await applyValues(page, values);
  await page.$eval(`#${id}`, el => el.click());
  await pause(60);
  const outputId = resultIds[id];
  const output = await page.$eval(`#${outputId}`, el => el.innerText.trim());
  const visible = await page.$eval(`#${outputId}`, el => el.classList.contains('show'));
  await page.close();
  if (!visible || !output) throw new Error(`${id}: resultado não foi exibido`);
  return output;
}

async function runParser(browser, baseURL) {
  const page = await browser.newPage();
  page.on('pageerror', error => { throw error; });
  await openApp(page, baseURL);
  await page.$eval('#labPaste', (el, text) => { el.value = text; }, parserFixture);
  await page.$eval('#parseLabs', el => el.click());
  await pause(60);
  const review = await page.$eval('#labReviewSummary', el => el.innerText.trim());
  const count = await page.$$eval('#labReviewTable tbody tr', rows => rows.length);
  await page.$eval('#confirmLabs', el => el.click());
  const summary = await page.$eval('#labCompactResult', el => el.innerText.trim());
  await page.close();
  if (!count || !summary || summary.includes('Os resultados organizados aparecerão')) throw new Error('Parser: não houve resultados organizados');
  return { review, rowCount: count, summary };
}

async function run() {
  const mode = process.argv[2] || 'test';
  const sourceArg = resolve(process.argv[3] || 'outputs/nutrinexo-etapa-4');
  const root = sourceArg.endsWith('.html') ? dirname(sourceArg) : sourceArg;
  const baselinePath = resolve(process.argv[4] || join(root, 'tests/baseline.json'));
  const { server, baseURL } = await startServer(root);
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  try {
    const actual = { calculators: {}, parser: null };
    for (const [id, values] of cases) { console.log(`Testando ${id}`); actual.calculators[id] = await runCase(browser, baseURL, id, values); }
    actual.parser = await runParser(browser, baseURL);
    if (mode === 'capture') {
      require('node:fs').writeFileSync(baselinePath, JSON.stringify(actual, null, 2) + '\n');
      console.log(`Baseline capturado: ${Object.keys(actual.calculators).length} ferramentas + parser (${actual.parser.rowCount} linhas).`);
      return;
    }
    const expected = require(baselinePath);
    const failures = [];
    for (const [id, output] of Object.entries(expected.calculators)) {
      if (actual.calculators[id] !== output) failures.push(`${id}: resultado divergente`);
    }
    if (JSON.stringify(actual.parser) !== JSON.stringify(expected.parser)) failures.push('parser: resultado divergente');
    if (failures.length) throw new Error(failures.join('\n'));
    console.log(`OK: ${Object.keys(expected.calculators).length} ferramentas e parser; saídas iguais à linha de base.`);
  } finally {
    await browser.close();
    await new Promise(resolveServer => server.close(resolveServer));
  }
}

run().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
