const PENDING_LABEL = 'A DEFINIR PELO REVISOR CLÍNICO';
const scenarioStylesReady = new Promise(resolve => {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('../css/cenarios.css', import.meta.url);
  stylesheet.addEventListener('load', resolve, { once: true });
  stylesheet.addEventListener('error', resolve, { once: true });
  document.head.append(stylesheet);
});
const PAGE_NAMES = new Set(['calculadoras', 'triagens', 'antropometrica', 'nutricional', 'exames', 'protocolos']);

function normalize(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('pt-BR');
}

function targetId(tool) {
  const slug = normalize(tool.heading)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `scenario-target-${tool.page}-${slug}`;
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function findHeading(page, text) {
  const expected = normalize(text);
  return [...page.querySelectorAll('h2, h3')].find(heading => normalize(heading.textContent) === expected);
}

function copyEvidence(source) {
  if (!source) return null;
  const copy = source.cloneNode(true);
  copy.hidden = false;
  copy.open = true;
  copy.dataset.scenarioCopy = 'true';
  copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  const sections = copy.querySelectorAll('.evidence-section');
  sections.forEach((section, index) => { section.open = index === 0; });
  return copy;
}

function createToolButton(tool, router, closeScenario) {
  const button = createElement('button', 'card tool-card', undefined);
  button.type = 'button';
  button.dataset.target = targetId(tool);
  const title = createElement('h3', '', tool.label);
  const action = createElement('span', 'card-link', 'Abrir ferramenta →');
  button.append(title, action);
  button.addEventListener('click', () => {
    const target = document.getElementById(targetId(tool));
    if (!target) return;
    closeScenario();
    const scroll = () => {
      target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
    };
    const route = `#${tool.page}`;
    if (window.location.hash === route) {
      router.go(tool.page);
      requestAnimationFrame(scroll);
      return;
    }
    const onHashChange = () => {
      if (window.location.hash !== route) return;
      window.removeEventListener('hashchange', onHashChange);
      requestAnimationFrame(scroll);
    };
    window.addEventListener('hashchange', onHashChange);
    router.go(tool.page);
  });
  return button;
}

function createTopic(topic, evidenceById) {
  const section = createElement('section', 'card card-pad scenario-topic');
  section.append(createElement('h3', '', topic.title));
  for (const group of topic.groups) {
    section.append(createElement('h4', 'evidence-area-title', group.label));
    const ids = group.evidenceIds || [];
    let rendered = 0;
    for (const id of ids) {
      const card = copyEvidence(evidenceById.get(id));
      if (card) { section.append(card); rendered += 1; }
    }
    if (group.pending || ids.length === 0 || rendered === 0) {
      section.append(createElement('p', 'scenario-pending', PENDING_LABEL));
    }
  }
  return section;
}

async function loadEvidenceById(library) {
  const response = await fetch(new URL('../data/evidencias.json', import.meta.url));
  if (!response.ok) throw new Error('As referências não puderam ser carregadas.');
  const data = await response.json();
  const cards = [...library.querySelectorAll('.evidence-card')];
  const evidenceById = new Map();
  for (const item of data.items) {
    const card = cards.find(candidate => candidate.dataset.evidence === item.evidence);
    if (card) evidenceById.set(item.id, card);
  }
  return evidenceById;
}

export async function initScenarios(router) {
  await scenarioStylesReady;
  const home = document.getElementById('page-inicio');
  const quickGrid = home?.querySelector('.home-routes');
  const library = document.getElementById('evidenceList');
  const calculator = document.querySelector('#page-calculadoras .two-col');
  if (!home || !quickGrid || !library || !calculator) {
    window.__NUTRINEXO_SCENARIOS_READY__ = true;
    return;
  }

  let data;
  try {
    const response = await fetch(new URL('../data/cenarios.json', import.meta.url));
    if (!response.ok) throw new Error('Não foi possível carregar o índice de cenários.');
    data = await response.json();
  } catch {
    window.__NUTRINEXO_SCENARIOS_READY__ = true;
    return;
  }

  let evidencePromise;
  const getEvidenceById = () => {
    if (!evidencePromise) evidencePromise = loadEvidenceById(library);
    return evidencePromise;
  };
  let renderRequest = 0;

  for (const scenario of data.scenarios || []) {
    for (const tool of scenario.tools || []) {
      if (!PAGE_NAMES.has(tool.page)) continue;
      const page = document.getElementById(`page-${tool.page}`);
      const heading = page && findHeading(page, tool.heading);
      if (!heading) continue;
      const id = targetId(tool);
      heading.id = id;
      heading.tabIndex = -1;
    }
  }

  calculator.id = 'needs-calculator';
  const calculatorTitle = calculator.querySelector('h3');
  if (calculatorTitle) {
    calculatorTitle.id = 'needs-calculator-title';
    calculatorTitle.tabIndex = -1;
  }
  const originalHomeElements = [
    home.querySelector('.heading-row'),
    home.querySelector('.hero'),
    home.querySelector('.section-title'),
    quickGrid,
    ...home.querySelectorAll('.home-embedded')
  ].filter(Boolean);
  const showHome = hidden => {
    originalHomeElements.forEach(element => {
      element.hidden = hidden;
    });
  };
  const view = createElement('section', 'scenario-view');
  view.hidden = true;
  view.setAttribute('aria-labelledby', 'scenarioViewTitle');
  view.append(createElement('p', 'note blue', 'Navegação sugerida; não é protocolo.'));
  const titleRow = createElement('div', 'heading-row');
  const title = createElement('h1', '', '');
  title.id = 'scenarioViewTitle';
  title.tabIndex = -1;
  titleRow.append(title);
  view.append(titleRow);
  const toolHeading = createElement('div', 'section-title');
  toolHeading.append(createElement('h2', '', 'Ferramentas relacionadas'));
  view.append(toolHeading);
  const toolGrid = createElement('div', 'tool-grid scenario-tools');
  view.append(toolGrid);
  const topics = createElement('div', 'scenario-topics');
  view.append(topics);
  const back = createElement('button', 'btn quiet small scenario-back', 'Voltar ao acesso rápido');
  back.type = 'button';
  back.addEventListener('click', () => {
    renderRequest += 1;
    view.hidden = true;
    showHome(false);
    const homeTitle = home.querySelector('h1');
    homeTitle?.focus({ preventScroll: true });
    homeTitle?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  view.append(back);
  quickGrid.after(view);

  quickGrid.replaceChildren();
  for (const scenario of data.scenarios) {
    const button = createElement('button', 'card tool-card scenario-card');
    button.type = 'button';
    button.dataset.scenario = scenario.id;
    const icon = createElement('span', 'tool-icon', scenario.icon || '•');
    icon.setAttribute('aria-hidden', 'true');
    button.append(
      icon,
      createElement('h3', '', scenario.label),
      createElement('span', 'card-link', 'Abrir tópico →')
    );
    button.addEventListener('click', async () => {
      const requestId = ++renderRequest;
      title.textContent = scenario.label;
      toolGrid.replaceChildren(...(scenario.tools || []).map(tool => createToolButton(tool, router, () => {
        renderRequest += 1;
        view.hidden = true;
        showHome(false);
      })));
      topics.replaceChildren();
      view.dataset.loadedScenario = '';
      showHome(true);
      view.hidden = false;
      title.focus({ preventScroll: true });
      view.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      try {
        const evidenceById = await getEvidenceById();
        if (requestId !== renderRequest) return;
        topics.replaceChildren(...(scenario.topics || []).map(topic => createTopic(topic, evidenceById)));
        view.dataset.loadedScenario = scenario.id;
      } catch {
        if (requestId !== renderRequest) return;
        topics.replaceChildren(createElement('p', 'note amber', 'Não foi possível carregar as referências; consulte a biblioteca de Protocolos e diretrizes.'));
        view.dataset.loadedScenario = 'error';
      }
    });
    quickGrid.append(button);
  }

  const needsButton = createElement('button', 'card tool-card scenario-card needs-access', undefined);
  needsButton.type = 'button';
  const needsIcon = createElement('span', 'tool-icon', '＋');
  needsIcon.setAttribute('aria-hidden', 'true');
  needsButton.append(
    needsIcon,
    createElement('h3', '', 'Calculadora de necessidades'),
    createElement('p', '', 'Energia, proteína e água'),
    createElement('span', 'card-link', 'Abrir calculadora →')
  );
  needsButton.addEventListener('click', () => {
    renderRequest += 1;
    showHome(false);
    view.hidden = true;
    const alreadyOnCalculator = window.location.hash === '#calculadoras';
    const target = document.getElementById('needs-calculator');
    const scroll = () => {
      target?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      target?.querySelector('h3')?.focus({ preventScroll: true });
    };
    if (alreadyOnCalculator) requestAnimationFrame(scroll);
    else window.addEventListener('hashchange', () => requestAnimationFrame(scroll), { once: true });
    router.go('calculadoras');
  });
  quickGrid.append(needsButton);

  window.__NUTRINEXO_SCENARIOS_READY__ = true;
}
