const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || '.');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/evidencias.json'), 'utf8'));
const areaIds = new Set(data.areas.map(area => area.id));
const allowedStatuses = new Set([
  'Pendente de conferência',
  'Extração parcial',
  'Síntese acadêmica · validar clinicamente',
]);

assert.equal(areaIds.size, data.areas.length, 'índice contém IDs de área repetidos');
assert(data.items.length > 0, 'biblioteca sem fichas');
for (const item of data.items) {
  assert.equal(typeof item.area, 'string', `ficha ${item.id}: campo area ausente`);
  assert(item.area.trim(), `ficha ${item.id}: campo area vazio`);
  assert(areaIds.has(item.area), `ficha ${item.id}: area "${item.area}" não existe no índice`);
  assert.equal(typeof item.status, 'string', `ficha ${item.id}: campo status ausente`);
  assert(allowedStatuses.has(item.status), `ficha ${item.id}: status inválido "${item.status}"`);
}
const pendingIds = data.items
  .filter(item => item.status === 'Pendente de conferência')
  .map(item => item.id)
  .sort((a, b) => a - b);
assert.deepEqual(pendingIds, [14, 26, 27], 'somente as três fichas com pendência declarada devem ter esse status');
console.log(`OK: ${data.items.length} fichas com área e status explícitos; todas as áreas existem no índice.`);
