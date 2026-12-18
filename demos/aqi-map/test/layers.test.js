import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  LAYERS,
  heatmapTileUrl,
  readableTextColor,
  relativeLuminance,
  rgbFromApiColor,
} from '../src/layers.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('every selectable layer button uses a supported Air Quality heatmap type', () => {
  const toggleGroup = html.match(/<div id="layer-toggle"[\s\S]*?<\/div>/)?.[0] || '';
  const selectableLayers = [...toggleGroup.matchAll(/data-layer="([^"]+)"/g)].map((match) => match[1]);

  assert.deepEqual(selectableLayers, [
    'US_AQI',
    'PM25_INDIGO_PERSIAN',
    'UAQI_RED_GREEN',
  ]);
  assert.deepEqual(selectableLayers, Object.keys(LAYERS));
});

test('PM2.5 tile URLs use the supported pollutant map type', () => {
  assert.equal(
    heatmapTileUrl('PM25_INDIGO_PERSIAN', { x: 1, y: 2 }, 3, 'test-key'),
    'https://airquality.googleapis.com/v1/mapTypes/PM25_INDIGO_PERSIAN/heatmapTiles/3/1/2?key=test-key',
  );
  assert.equal(heatmapTileUrl('PM25_INDEX', { x: 1, y: 2 }, 3, 'test-key'), null);
});

test('readableTextColor returns dark ink for #00e400 Good US AQI using WCAG relative luminance', () => {
  const goodGreen = { red: 0, green: 228, blue: 0 };
  assert.ok(relativeLuminance(goodGreen) > 0.5);
  assert.equal(readableTextColor(goodGreen), '#08111f');
  assert.equal(readableTextColor(rgbFromApiColor({ green: 228 / 255 })), '#08111f');

  assert.equal(readableTextColor({ red: 255, green: 255, blue: 0 }), '#08111f');
  assert.equal(readableTextColor({ red: 255, green: 126, blue: 0 }), '#08111f');
  assert.equal(readableTextColor({ red: 143, green: 63, blue: 151 }), '#ffffff');
  assert.equal(readableTextColor({ red: 126, green: 0, blue: 35 }), '#ffffff');
});

test('index.html retains Fieldwork navigation, viewport-fit=cover, and accessible legend/conditions', () => {
  assert.match(html, /<a class="home-link" href="\/"[^>]*>&larr; Fieldwork<\/a>/);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /<div id="legend" class="legend" role="img" aria-label="/);
  assert.doesNotMatch(html, /<section id="conditions"[^>]*aria-live=/);
});
