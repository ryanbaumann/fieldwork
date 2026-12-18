import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { installAnalytics } from '../../shared/analytics.mjs';
import {
  AIR_QUALITY_HOST,
  LAYERS,
  heatmapTileUrl,
  readableTextColor,
  rgbFromApiColor,
} from './layers.js';
import './styles.css';

installAnalytics(import.meta.env.VITE_ANALYTICS_MEASUREMENT_ID);

const API_KEY = import.meta.env.VITE_GMP_API_KEY;
const DEFAULT_CENTER = { lat: 37.7749, lng: -122.4194 };
const DEFAULT_OPACITY = 0.68;
const SOLUTION_ID = 'gmp_git_agentskills_v1';

const STARTER_CITIES = [
  { id: 'san-francisco', label: 'San Francisco', aliases: ['sf', 'san francisco'], latLng: { lat: 37.7749, lng: -122.4194 }, zoom: 10 },
  { id: 'los-angeles', label: 'Los Angeles', aliases: ['la', 'los angeles'], latLng: { lat: 34.0522, lng: -118.2437 }, zoom: 10 },
  { id: 'new-york', label: 'New York', aliases: ['ny', 'nyc', 'new york'], latLng: { lat: 40.7128, lng: -74.006 }, zoom: 10 },
];

const state = {
  map: null,
  markerClass: null,
  heatmapLayer: null,
  marker: null,
  pendingMarkerLatLng: null,
  activeLayer: 'US_AQI',
  opacity: DEFAULT_OPACITY,
  lookupController: null,
  lastLookup: null,
  activeCityId: 'san-francisco',
  mapAuthFailed: false,
};

const mobileSheetQuery = window.matchMedia('(max-width: 820px)');
const lightSchemeQuery = window.matchMedia('(prefers-color-scheme: light)');

const elements = {
  panel: document.querySelector('.panel'),
  panelContent: document.querySelector('#panel-content'),
  mobileSheetBar: document.querySelector('#mobile-sheet-bar'),
  panelToggle: document.querySelector('#panel-toggle'),
  sheetSearchBtn: document.querySelector('#sheet-search-btn'),
  sheetAqi: document.querySelector('#sheet-aqi'),
  sheetCity: document.querySelector('#sheet-city'),
  sheetMeta: document.querySelector('#sheet-meta'),
  sheetGuidance: document.querySelector('#sheet-guidance'),
  map: document.querySelector('#map'),
  mapFallback: document.querySelector('#map-fallback'),
  mapFallbackTitle: document.querySelector('#map-fallback-title'),
  mapFallbackMessage: document.querySelector('#map-fallback-message'),
  status: document.querySelector('#status'),
  locateButton: document.querySelector('#locate-button'),
  cityChips: [...document.querySelectorAll('.city-chip')],
  layerButtons: [...document.querySelectorAll('.layer-button')],
  legend: document.querySelector('#legend'),
  legendBar: document.querySelector('#legend-bar'),
  legendMin: document.querySelector('#legend-min'),
  legendMax: document.querySelector('#legend-max'),
  searchSlot: document.querySelector('#search-slot'),
  fallbackSearchInput: document.querySelector('#place-search'),
  conditions: document.querySelector('#conditions'),
  locationLabel: document.querySelector('#location-label'),
  aqiValue: document.querySelector('#aqi-value'),
  aqiCategory: document.querySelector('#aqi-category'),
  aqiIndexName: document.querySelector('#aqi-index-name'),
  aqiPollutant: document.querySelector('#aqi-pollutant'),
  pollutantList: document.querySelector('#pollutant-list'),
  pollutantDetails: document.querySelector('#pollutant-details'),
  pollutantEffects: document.querySelector('#pollutant-effects'),
  pollutantSources: document.querySelector('#pollutant-sources'),
  generalGuidance: document.querySelector('#general-guidance'),
  sensitiveGuidanceWrap: document.querySelector('#sensitive-guidance-wrap'),
  sensitiveGuidance: document.querySelector('#sensitive-guidance'),
  aqiTime: document.querySelector('#aqi-time'),
};

function setStatus(message, tone = 'neutral') {
  elements.status.textContent = message;
  elements.status.dataset.tone = tone;
}

function showMapFallback(title, message) {
  if (!elements.mapFallback) return;
  elements.mapFallbackTitle.textContent = title;
  elements.mapFallbackMessage.textContent = message;
  elements.mapFallback.hidden = false;
}

function hideMapFallback() {
  if (!elements.mapFallback || state.mapAuthFailed) return;
  elements.mapFallback.hidden = true;
}

function syncSheetPeekHeight() {
  if (!elements.mobileSheetBar || !mobileSheetQuery.matches) return;
  const height = elements.mobileSheetBar.getBoundingClientRect().height;
  if (height > 0) {
    elements.panel.style.setProperty('--sheet-peek', `${Math.ceil(height)}px`);
  }
}

function getSheetOcclusionHeight() {
  if (!mobileSheetQuery.matches) return 0;
  return Math.ceil(elements.mobileSheetBar?.getBoundingClientRect().height || 168);
}

function setPanelExpanded(expanded) {
  const collapsed = !expanded && mobileSheetQuery.matches;
  elements.panel.dataset.collapsed = String(collapsed);
  elements.panelContent.inert = collapsed;
  elements.panelToggle.setAttribute('aria-expanded', String(!collapsed));
  elements.panelToggle.setAttribute('aria-label', collapsed ? 'Show air quality details' : 'Hide air quality details');
  elements.panelToggle.textContent = collapsed ? 'Details' : 'Hide';
  requestAnimationFrame(syncSheetPeekHeight);
}

function setActiveCityChip(cityId) {
  state.activeCityId = cityId;
  elements.cityChips.forEach((chip) => {
    chip.setAttribute('aria-pressed', String(chip.dataset.city === cityId));
  });
}

function focusMapOn(latLng, zoom = 10) {
  if (!state.map) return;
  state.map.setCenter(latLng);
  state.map.setZoom(zoom);
  if (mobileSheetQuery.matches) {
    const peek = getSheetOcclusionHeight();
    state.map.panBy(0, Math.round(peek / 2));
  }
}

function applyLegend() {
  const layer = LAYERS[state.activeLayer];
  elements.legendBar.style.background = layer.gradient;
  elements.legendMin.textContent = layer.min;
  elements.legendMax.textContent = layer.max;
  elements.legend.setAttribute('aria-label', layer.ariaLabel);
}

function applyHeatmap() {
  if (!state.map) return;
  state.map.overlayMapTypes.clear();
  state.heatmapLayer = new google.maps.ImageMapType({
    getTileUrl: (coordinate, zoom) => heatmapTileUrl(state.activeLayer, coordinate, zoom, API_KEY),
    tileSize: new google.maps.Size(256, 256),
    maxZoom: 16,
    opacity: state.opacity,
    name: 'Air quality',
  });
  state.map.overlayMapTypes.push(state.heatmapLayer);
}

function pickIndex(indexes = []) {
  const preferred = LAYERS[state.activeLayer].indexCode;
  return indexes.find((index) => index.code === preferred) || indexes[0] || null;
}

function formatConcentration(concentration) {
  if (!concentration) return '';
  const units = {
    MICROGRAMS_PER_CUBIC_METER: 'µg/m³',
    PARTS_PER_BILLION: 'ppb',
    PARTS_PER_MILLION: 'ppm',
  };
  return `${concentration.value} ${units[concentration.units] || String(concentration.units || '').toLowerCase().replaceAll('_', ' ')}`.trim();
}

function renderPollutants(payload, dominantCode) {
  const pollutants = [...(payload.pollutants || [])]
    .sort((first, second) => Number(second.code === dominantCode) - Number(first.code === dominantCode))
    .slice(0, 4);
  elements.pollutantList.replaceChildren();
  pollutants.forEach((pollutant) => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = pollutant.displayName || pollutant.code;
    const value = document.createElement('span');
    value.textContent = formatConcentration(pollutant.concentration);
    item.append(name, value);
    elements.pollutantList.append(item);
  });

  const dominant = pollutants.find((pollutant) => pollutant.code === dominantCode);
  const additionalInfo = dominant?.additionalInfo;
  elements.pollutantDetails.hidden = !(additionalInfo?.effects || additionalInfo?.sources);
  elements.pollutantEffects.textContent = additionalInfo?.effects ? `Health effects: ${additionalInfo.effects}` : '';
  elements.pollutantSources.textContent = additionalInfo?.sources ? `Common sources: ${additionalInfo.sources}` : '';
}

function renderGuidance(recommendations = {}) {
  elements.generalGuidance.textContent = recommendations.generalPopulation
    || 'No general-population guidance was returned for this point.';
  const groups = [
    ['People with lung conditions', recommendations.lungDiseasePopulation],
    ['People with heart conditions', recommendations.heartDiseasePopulation],
    ['Older adults', recommendations.elderly],
    ['Children', recommendations.children],
    ['Pregnant people', recommendations.pregnantWomen],
    ['Athletes', recommendations.athletes],
  ].filter(([, guidance]) => guidance);
  elements.sensitiveGuidanceWrap.hidden = groups.length === 0;
  elements.sensitiveGuidance.replaceChildren();
  groups.forEach(([label, guidance]) => {
    const item = document.createElement('p');
    const heading = document.createElement('strong');
    heading.textContent = `${label}: `;
    item.append(heading, guidance);
    elements.sensitiveGuidance.append(item);
  });
}

function updateSheetSummary({ city, aqiText = '–', bgColor = '', textColor = '', meta = '', guidance = '' }) {
  elements.sheetCity.textContent = city;
  elements.sheetAqi.textContent = aqiText;
  elements.sheetAqi.style.background = bgColor;
  elements.sheetAqi.style.color = textColor;
  elements.sheetMeta.textContent = meta;
  elements.sheetGuidance.textContent = guidance;
  elements.sheetGuidance.hidden = !guidance;
  requestAnimationFrame(syncSheetPeekHeight);
}

function renderConditions(payload, latLng, locationName) {
  state.lastLookup = { payload, latLng, locationName };
  const placeLabel = locationName || 'Selected map point';
  const index = pickIndex(payload.indexes);

  if (!index) {
    elements.conditions.hidden = true;
    updateSheetSummary({
      city: placeLabel,
      meta: 'No air quality data for this point',
    });
    setStatus('No air quality data is available for that point.', 'error');
    return;
  }

  const aqiText = index.aqiDisplay || String(index.aqi ?? '–');
  const color = rgbFromApiColor(index.color);
  const bgColor = `rgb(${color.red}, ${color.green}, ${color.blue})`;
  const textColor = readableTextColor(color);
  const indexLabel = LAYERS[state.activeLayer]?.label || index.displayName || index.code;

  elements.conditions.hidden = false;
  elements.locationLabel.textContent = placeLabel;
  elements.aqiValue.textContent = aqiText;
  elements.aqiValue.style.background = bgColor;
  elements.aqiValue.style.color = textColor;
  elements.aqiCategory.textContent = index.category || '';
  elements.aqiIndexName.textContent = index.displayName || index.code;
  elements.aqiPollutant.textContent = index.dominantPollutant
    ? `Dominant: ${index.dominantPollutant.toUpperCase()}`
    : '';

  renderGuidance(payload.healthRecommendations);
  renderPollutants(payload, index.dominantPollutant);

  const time = payload.dateTime ? new Date(payload.dateTime) : null;
  elements.aqiTime.textContent = time
    ? time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : 'Current';

  updateSheetSummary({
    city: placeLabel,
    aqiText,
    bgColor,
    textColor,
    meta: [index.category, indexLabel].filter(Boolean).join(' · '),
    guidance: payload.healthRecommendations?.generalPopulation || '',
  });

  const summaryParts = [`${aqiText} ${indexLabel}`, index.category].filter(Boolean);
  setStatus(`${placeLabel}: ${summaryParts.join(', ')}`, 'success');
}

async function lookupConditions(latLng, locationName = '') {
  if (!Number.isFinite(latLng.lat) || !Number.isFinite(latLng.lng)
    || latLng.lat < -90 || latLng.lat > 90 || latLng.lng < -180 || latLng.lng > 180) {
    setStatus('Choose a valid point on the map.', 'error');
    return;
  }

  state.lookupController?.abort();
  state.lookupController = new AbortController();
  const label = locationName || 'Selected map point';
  setStatus(`Checking ${label} air quality…`);
  updateSheetSummary({ city: label, meta: 'Checking air quality…' });
  placeMarker(latLng);

  try {
    const response = await fetch(`${AIR_QUALITY_HOST}/currentConditions:lookup?key=${API_KEY}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Goog-Maps-Solution-ID': SOLUTION_ID,
      },
      signal: state.lookupController.signal,
      body: JSON.stringify({
        location: { latitude: latLng.lat, longitude: latLng.lng },
        universalAqi: true,
        extraComputations: [
          'LOCAL_AQI',
          'HEALTH_RECOMMENDATIONS',
          'DOMINANT_POLLUTANT_CONCENTRATION',
          'POLLUTANT_CONCENTRATION',
          'POLLUTANT_ADDITIONAL_INFO',
        ],
        languageCode: 'en',
      }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error?.message || 'Air Quality API request failed.');
    renderConditions(payload, latLng, locationName);
  } catch (error) {
    if (error.name === 'AbortError') return;
    elements.conditions.hidden = true;
    updateSheetSummary({ city: label, meta: 'Air quality unavailable' });
    setStatus(error.message, 'error');
  }
}

function addMarkerContent(marker, content) {
  if (typeof marker.append === 'function') {
    marker.append(content);
  } else {
    marker.content = content;
  }
}

function placeMarker(latLng) {
  if (!state.map || !state.markerClass) {
    state.pendingMarkerLatLng = latLng;
    return;
  }
  state.pendingMarkerLatLng = null;
  if (state.marker) {
    state.marker.position = latLng;
    return;
  }
  state.marker = new state.markerClass({
    map: state.map,
    position: latLng,
    title: 'Air quality lookup point',
  });
  const markerContent = document.createElement('span');
  markerContent.className = 'lookup-marker';
  markerContent.setAttribute('aria-hidden', 'true');
  addMarkerContent(state.marker, markerContent);
}

function bindFallbackSearch() {
  const input = elements.fallbackSearchInput;
  if (!input) return;
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const query = input.value.trim().toLowerCase();
    if (!query) return;

    const matchedCity = STARTER_CITIES.find(
      (city) => city.label.toLowerCase() === query || city.aliases.includes(query),
    );
    if (matchedCity) {
      setActiveCityChip(matchedCity.id);
      focusMapOn(matchedCity.latLng, matchedCity.zoom);
      lookupConditions(matchedCity.latLng, matchedCity.label);
      return;
    }

    const coordsMatch = query.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (coordsMatch) {
      const latLng = { lat: Number(coordsMatch[1]), lng: Number(coordsMatch[2]) };
      setActiveCityChip(null);
      focusMapOn(latLng, 10);
      lookupConditions(latLng, 'Selected coordinates');
      return;
    }

    setStatus('Place search is unavailable right now. Pick a starter city or tap the map.', 'error');
  });
}

async function attachPlaceSearch(PlaceAutocompleteElement) {
  try {
    const autocomplete = new PlaceAutocompleteElement({
      internalUsageAttributionIds: [SOLUTION_ID],
    });
    autocomplete.id = 'place-search';
    autocomplete.placeholder = 'Search a city, address, or ZIP';
    autocomplete.setAttribute('aria-label', 'Search a city, address, or ZIP');
    elements.searchSlot.replaceChildren(autocomplete);
    autocomplete.addEventListener('gmp-select', async ({ placePrediction }) => {
      const place = placePrediction.toPlace();
      await place.fetchFields({ fields: ['location', 'viewport', 'displayName'] });
      if (!place.location) return;
      const latLng = { lat: place.location.lat(), lng: place.location.lng() };
      setActiveCityChip(null);
      if (place.viewport) {
        const padding = mobileSheetQuery.matches
          ? { top: 72, right: 24, bottom: getSheetOcclusionHeight() + 24, left: 24 }
          : { top: 48, right: 48, bottom: 48, left: 48 };
        state.map.fitBounds(place.viewport, padding);
      } else {
        focusMapOn(latLng, 10);
      }
      lookupConditions(latLng, place.displayName || 'Selected place');
    });
  } catch (error) {
    console.warn('Place search unavailable:', error);
    if (elements.fallbackSearchInput) {
      elements.fallbackSearchInput.placeholder = 'Autocomplete unavailable. Try a city or tap the map.';
    }
  }
}

function useCurrentLocation() {
  if (!navigator.geolocation) {
    setStatus('This browser does not provide location access.', 'error');
    return;
  }
  elements.locateButton.disabled = true;
  setStatus('Getting your location…');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const latLng = { lat: coords.latitude, lng: coords.longitude };
    setActiveCityChip(null);
    focusMapOn(latLng, 11);
    lookupConditions(latLng, 'Your location');
    elements.locateButton.disabled = false;
  }, (error) => {
    const message = error.code === error.PERMISSION_DENIED
      ? 'Location access was declined. Search or tap the map instead.'
      : 'Your location is unavailable right now. Search or tap the map instead.';
    setStatus(message, 'error');
    elements.locateButton.disabled = false;
  }, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 });
}

function setActiveLayer(layerKey) {
  if (!LAYERS[layerKey] || state.activeLayer === layerKey) return;
  state.activeLayer = layerKey;
  elements.layerButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.layer === layerKey));
  });
  applyLegend();
  applyHeatmap();
  if (state.lastLookup) {
    renderConditions(state.lastLookup.payload, state.lastLookup.latLng, state.lastLookup.locationName);
  }
}

function bindMobileSheetDrag() {
  const bar = elements.mobileSheetBar;
  if (!bar) return;

  let startY = null;
  let startTime = 0;
  let wasCollapsed = false;
  let dragging = false;
  let baseOffset = 0;
  let maxOffset = 1;

  const endDrag = (clientY) => {
    if (startY === null) return;
    const deltaY = clientY - startY;
    const elapsed = Math.max(1, performance.now() - startTime);
    const velocity = deltaY / elapsed;
    const didDrag = dragging;
    startY = null;
    dragging = false;
    elements.panel.classList.remove('is-dragging');
    elements.panel.style.transform = '';

    if (!didDrag) {
      setPanelExpanded(wasCollapsed);
      return;
    }

    if (wasCollapsed) {
      setPanelExpanded(deltaY < -44 || velocity < -0.35);
    } else {
      setPanelExpanded(!(deltaY > 44 || velocity > 0.35));
    }
  };

  bar.addEventListener('pointerdown', (event) => {
    if (!mobileSheetQuery.matches || event.button !== 0) return;
    if (event.target.closest('button, a, input, summary')) return;
    startY = event.clientY;
    startTime = performance.now();
    wasCollapsed = elements.panel.dataset.collapsed === 'true';
    dragging = false;
    const peek = getSheetOcclusionHeight();
    maxOffset = Math.max(1, elements.panel.offsetHeight - peek);
    baseOffset = wasCollapsed ? maxOffset : 0;
    bar.setPointerCapture?.(event.pointerId);
  });

  bar.addEventListener('pointermove', (event) => {
    if (startY === null) return;
    const deltaY = event.clientY - startY;
    if (!dragging && Math.abs(deltaY) < 6) return;
    if (!dragging) {
      dragging = true;
      elements.panel.classList.add('is-dragging');
    }
    const clampedY = Math.max(0, Math.min(maxOffset, baseOffset + deltaY));
    elements.panel.style.transform = `translateY(${clampedY}px)`;
  });

  bar.addEventListener('pointerup', (event) => endDrag(event.clientY));
  bar.addEventListener('pointercancel', (event) => endDrag(event.clientY));

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(() => syncSheetPeekHeight());
    observer.observe(bar);
  }
}

function bindUi() {
  elements.panelToggle.addEventListener('click', () => {
    setPanelExpanded(elements.panel.dataset.collapsed === 'true');
  });

  elements.sheetSearchBtn?.addEventListener('click', () => {
    setPanelExpanded(true);
    elements.panel.scrollTop = 0;
    requestAnimationFrame(() => {
      const searchEl = elements.searchSlot.querySelector('gmp-place-autocomplete, input');
      searchEl?.focus();
    });
  });

  elements.locateButton.addEventListener('click', useCurrentLocation);
  bindFallbackSearch();
  bindMobileSheetDrag();

  elements.cityChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const city = STARTER_CITIES.find((entry) => entry.id === chip.dataset.city);
      if (!city) return;
      setActiveCityChip(city.id);
      focusMapOn(city.latLng, city.zoom);
      lookupConditions(city.latLng, city.label);
    });
  });

  elements.layerButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setActiveLayer(button.dataset.layer);
    });
  });

  mobileSheetQuery.addEventListener('change', () => {
    setPanelExpanded(!mobileSheetQuery.matches);
    state.map?.setOptions({ fullscreenControl: !mobileSheetQuery.matches });
  });

  applyLegend();
  setPanelExpanded(!mobileSheetQuery.matches);
}

async function init() {
  bindUi();
  if (!API_KEY) {
    setStatus('Set VITE_GMP_API_KEY with Maps JavaScript, Places, and Air Quality enabled.', 'error');
    updateSheetSummary({
      city: 'San Francisco',
      meta: 'API key required for live air quality',
    });
    showMapFallback(
      'Map preview unavailable',
      'Set VITE_GMP_API_KEY with Maps JavaScript, Places, and Air Quality enabled.',
    );
    return;
  }

  const initialLookupPromise = lookupConditions(DEFAULT_CENTER, 'San Francisco');

  window.gm_authFailure = () => {
    state.mapAuthFailed = true;
    showMapFallback(
      'Map failed to load',
      'Check your browser key, HTTP referrer restrictions, and enabled Maps APIs.',
    );
    if (!state.lastLookup) {
      setStatus('Google Maps failed to load. Check the browser key and enabled APIs.', 'error');
    }
  };

  setOptions({ key: API_KEY, v: 'weekly', authReferrerPolicy: 'origin' });
  let Map;
  let ControlPosition;
  let ColorScheme;
  let PlaceAutocompleteElement;
  try {
    const [mapsLibrary, coreLibrary, markerLibrary, placesLibrary] = await Promise.all([
      importLibrary('maps'),
      importLibrary('core'),
      importLibrary('marker'),
      importLibrary('places'),
    ]);
    ({ Map } = mapsLibrary);
    ControlPosition = mapsLibrary.ControlPosition
      ?? coreLibrary.ControlPosition
      ?? globalThis.google?.maps?.ControlPosition;
    ColorScheme = mapsLibrary.ColorScheme
      ?? coreLibrary.ColorScheme
      ?? globalThis.google?.maps?.ColorScheme;
    state.markerClass = markerLibrary.AdvancedMarkerElement;
    ({ PlaceAutocompleteElement } = placesLibrary);
  } catch (error) {
    console.error('Google Maps failed to load:', error);
    showMapFallback(
      'Map failed to load',
      'Check your browser key, HTTP referrer restrictions, and enabled Maps APIs.',
    );
    await initialLookupPromise;
    if (!state.lastLookup) {
      setStatus('Google Maps failed to load. Check the browser key and enabled APIs.', 'error');
    }
    return;
  }

  hideMapFallback();
  const colorScheme = ColorScheme?.FOLLOW_SYSTEM
    || (lightSchemeQuery.matches ? 'LIGHT' : 'DARK');

  state.map = new Map(elements.map, {
    center: DEFAULT_CENTER,
    zoom: 9,
    mapId: '9e6b48a5b3653026f9d7556d',
    colorScheme,
    clickableIcons: false,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: !mobileSheetQuery.matches,
    zoomControl: true,
    zoomControlOptions: {
      position: ControlPosition?.TOP_RIGHT ?? 3,
    },
    internalUsageAttributionIds: [SOLUTION_ID],
  });

  applyHeatmap();
  placeMarker(state.pendingMarkerLatLng || DEFAULT_CENTER);
  if (mobileSheetQuery.matches) {
    focusMapOn(state.pendingMarkerLatLng || DEFAULT_CENTER, 9);
  }
  attachPlaceSearch(PlaceAutocompleteElement);
  state.map.addListener('click', ({ latLng }) => {
    setActiveCityChip(null);
    lookupConditions({ lat: latLng.lat(), lng: latLng.lng() }, 'Selected map point');
  });
}

init().catch((error) => {
  console.error('Initialization failed:', error);
  setStatus(`Initialization failed: ${error.message}`, 'error');
});
