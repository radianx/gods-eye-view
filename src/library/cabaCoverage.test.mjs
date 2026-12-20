import assert from 'node:assert/strict';
import test from 'node:test';
import entry from './entries/buenos-aires-enforcement-cameras.json' with { type: 'json' };
import { loadLibraryDataset } from './formats.js';

const header = 'latitud;longitud;ubicación\n';
const row = '-34,622780;-58,379774;Autopista\n';
const load = (csv, dataset = entry) =>
  loadLibraryDataset(dataset, async () => csv);

test('CABA rejects empty, header-only and entirely unusable feeds', async () => {
  await assert.rejects(load(''), /no header/);
  await assert.rejects(load(header), /no usable cameras/);
  await assert.rejects(load(header + 'bad;;x\n'), /no usable cameras/);
});

test('CABA rejects a misplaced point even past the display cap', async () => {
  const limited = { ...entry, source: { ...entry.source, maxFeatures: 1 } };
  for (const point of ['-34;-58,38', '-34,62;-58', '-58,38;-34,62']) {
    await assert.rejects(
      load(header + row + point + ';x\n', limited),
      /outside CABA coverage/,
    );
  }
});

test('CABA includes coverage edges and keeps repeated rows', async () => {
  const [w, s, e, n] = entry.coverage.bbox;
  const edges = `${s};${w};SW\n${n};${e};NE\n`.replaceAll('.', ',');
  const result = await load(header + edges + row + row);
  assert.equal(result.features.length, 4);
});

test('other CSV entries retain empty and out-of-area results', async () => {
  const other = { ...entry, id: 'other' };
  assert.equal((await load(header, other)).features.length, 0);
  assert.equal((await load(header + '1;2;x\n', other)).features.length, 1);
});
