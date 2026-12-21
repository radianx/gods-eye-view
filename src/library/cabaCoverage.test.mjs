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
  await assert.rejects(load(header), /no usable points/);
  await assert.rejects(load(header + 'bad;;x\n'), /no usable points/);
  await assert.rejects(load(header + '1;2;x\n'), /no usable points/);
});

test('coverage drops misplaced points before the display cap', async () => {
  const limited = { ...entry, source: { ...entry.source, maxFeatures: 1 } };
  for (const point of ['-34;-58,38', '-34,62;-58', '-58,38;-34,62']) {
    const bad = point + ';x\n';
    for (const csv of [bad + row, row + bad]) {
      const result = await load(header + csv, limited);
      assert.equal(result.features.length, 1);
      assert.deepEqual(result.features[0].geometry.coordinates, [
        -58.379774, -34.62278,
      ]);
      assert.equal(result.dropped, 1);
      assert.equal(result.truncated, false);
    }
  }
});

test('coverage counts invalid and misplaced rows separately from truncation', async () => {
  const limited = { ...entry, source: { ...entry.source, maxFeatures: 1 } };
  const result = await load(
    header + 'bad;;x\n' + row + row + '1;2;x\n',
    limited,
  );
  assert.equal(result.features.length, 1);
  assert.equal(result.dropped, 2);
  assert.equal(result.truncated, true);
});

test('CABA includes coverage edges and keeps repeated rows', async () => {
  const [w, s, e, n] = entry.coverage.bbox;
  const edges = `${s};${w};SW\n${n};${e};NE\n`.replaceAll('.', ',');
  const result = await load(header + edges + row + row);
  assert.equal(result.features.length, 4);
  assert.equal(result.dropped, 0);
});

test('coverage is opt-in and independent of entry id', async () => {
  const other = { ...entry, id: 'other' };
  assert.equal((await load(header + row + '1;2;x\n', other)).dropped, 1);
  const { enforceCoverage, ...source } = entry.source;
  for (const settings of [source, { ...source, enforceCoverage: false }]) {
    const unbounded = { ...entry, source: settings };
    assert.equal((await load(header, unbounded)).features.length, 0);
    assert.equal((await load(header + '1;2;x\n', unbounded)).features.length, 1);
  }
});

test('coverage can protect another fixed point format', async () => {
  const other = {
    ...entry,
    id: 'other-json',
    source: {
      ...entry.source,
      format: 'json',
      columns: { lat: 'lat', lon: 'lon' },
    },
  };
  const result = await load(
    JSON.stringify([
      { lat: 1, lon: 2 },
      { lat: -34.62, lon: -58.38 },
    ]),
    other,
  );
  assert.equal(result.features.length, 1);
  assert.equal(result.dropped, 1);
});

test('coverage checks later ArcGIS pages before applying the feature cap', async () => {
  const point = (coordinates) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates },
    properties: {},
  });
  const other = {
    ...entry,
    source: { ...entry.source, format: 'arcgis', maxFeatures: 1, maxPages: 2 },
  };
  let pages = 0;
  const result = await loadLibraryDataset(other, async (url) => {
    assert.equal(new URL(url).searchParams.get('resultOffset'), String(pages));
    const features = [point(pages++ === 0 ? [2, 1] : [-58.38, -34.62])];
    return JSON.stringify({
      type: 'FeatureCollection',
      features,
      exceededTransferLimit: pages === 1,
    });
  });
  assert.equal(pages, 2);
  assert.equal(result.features.length, 1);
  assert.equal(result.dropped, 1);
  assert.equal(result.truncated, false);
});
