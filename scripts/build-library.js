const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'data/evidencias.json');
const target = path.join(root, 'index.html');
const startMarker = '<!-- NUTRINEXO_EVIDENCE_LIBRARY_START -->';
const endMarker = '<!-- NUTRINEXO_EVIDENCE_LIBRARY_END -->';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function renderLibrary(data) {
  const areaById = new Map(data.areas.map(area => [area.id, area]));
  const statusClassByValue = {
    'Pendente de conferência': 'pending',
    'Extração parcial': 'partial',
    'Síntese acadêmica · validar clinicamente': 'review',
  };
  const grouped = new Map();
  for (const item of data.items) {
    if (!grouped.has(item.area)) grouped.set(item.area, []);
    grouped.get(item.area).push(item);
  }
  const navigation = [];
  const sections = [];
  for (const area of data.areas) {
    const items = grouped.get(area.id);
    if (!items?.length) continue;
    const areaLabel = escapeHtml(area.label);
    const sectionId = `evidence-area-${escapeHtml(area.id)}`;
    navigation.push(`<a href="#${sectionId}" aria-label="${areaLabel}, ${items.length} referências">${areaLabel}</a>`);
    const cards = items.map(item => {
      const blocks = [
        ['Recomendações e pontos conferidos', item.recommendations_html],
        ['Aplicabilidade, ressalvas e status', item.context_html],
        ['Fonte e rastreabilidade', item.sources_html],
      ].filter(([, nodes]) => nodes?.length).map(([label, nodes]) =>
        `<details class="evidence-section"><summary>${label}</summary><div class="evidence-section-content">${nodes.join('')}</div></details>`
      ).join('');
      const summary = item.summary
        ? `<div class="evidence-brief"><strong>Em síntese</strong><div>${escapeHtml(item.summary)}</div></div>`
        : '';
      const itemArea = areaById.get(item.area);
      const statusClass = statusClassByValue[item.status];
      return `<details class="card evidence-sheet evidence-card" data-evidence="${escapeHtml(item.evidence)}"><summary><div class="evidence-summary-copy"><span class="tag">${item.tag_html}</span><h3>${item.title_html}</h3><div class="evidence-meta"><span>${escapeHtml(itemArea.label)}</span><span class="evidence-state ${statusClass}">${escapeHtml(item.status)}</span></div></div></summary><div class="evidence-body">${summary}<div class="evidence-sections">${blocks}</div></div></details>`;
    }).join('');
    sections.push(`<section class="evidence-area" id="${sectionId}"><h3 class="evidence-area-title" id="evidence-heading-${escapeHtml(area.id)}" tabindex="-1">${areaLabel}<span class="area-count">${items.length} referência${items.length === 1 ? '' : 's'}</span></h3><div class="evidence-area-list">${cards}</div></section>`);
  }
  return `<nav class="evidence-index" aria-label="Índice por área clínica">${navigation.join('')}</nav><div class="protocol-cards evidence-groups" id="evidenceList">${sections.join('')}</div><div class="note blue evidence-list-empty" id="evidenceNoResults" hidden>Nenhuma referência corresponde à pesquisa.</div>`;
}

const html = fs.readFileSync(target, 'utf8');
const start = html.indexOf(startMarker);
const end = html.indexOf(endMarker);
if (start < 0 || end < 0 || end < start || html.indexOf(startMarker, start + startMarker.length) >= 0 || html.indexOf(endMarker, end + endMarker.length) >= 0) {
  throw new Error('Não encontrei exatamente uma área marcada para gerar a biblioteca.');
}
const data = JSON.parse(fs.readFileSync(source, 'utf8'));
const areaIds = new Set(data.areas.map(area => area.id));
const allowedStatuses = new Set(['Pendente de conferência', 'Extração parcial', 'Síntese acadêmica · validar clinicamente']);
if (data.items.length !== 40 || data.items.some(item => !item.area || !areaIds.has(item.area) || !allowedStatuses.has(item.status))) {
  throw new Error('A biblioteca não contém as 40 fichas esperadas ou há ficha com área/status ausente ou inválido.');
}
const replacement = `${startMarker}\n${renderLibrary(data)}\n${endMarker}`;
const updated = html.slice(0, start) + replacement + html.slice(end + endMarker.length);
if (process.argv.includes('--check')) {
  if (updated !== html) {
    throw new Error('A biblioteca do index.html está desatualizada. Execute npm run build:library e repita os testes.');
  }
  console.log(`OK: biblioteca sincronizada (${data.items.length} fichas, ${groupedAreaCount(data)} áreas).`);
} else {
  fs.writeFileSync(target, updated);
  console.log(`Biblioteca estática gerada a partir de ${data.items.length} fichas em ${groupedAreaCount(data)} áreas.`);
}

function groupedAreaCount(data) {
  return new Set(data.items.map(item => item.area)).size;
}
