import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { installAnalytics } from '../../shared/analytics.mjs';
import { containsLocation, midpoint, nearbySearchRadius, buildMapsShortlistUrl } from './geo.js';
import { createPlaceDetailsContent } from './place-details.js';
import { STARTER_PAIRS, PLACE_TYPE_OPTIONS } from './presets.js';
import './styles.css';

installAnalytics(import.meta.env.VITE_ANALYTICS_MEASUREMENT_ID);

const API_KEY = import.meta.env.VITE_GMP_API_KEY;
const DEFAULT_CENTER = { lat: 37.7749, lng: -122.4194 };
const ORIGIN_COLORS = { a: '#0891b2', b: '#db2777' };
const PLACE_TYPES = Object.fromEntries(
  PLACE_TYPE_OPTIONS.map((option) => [option.id, option.includedPrimaryTypes]),
);
const PLACE_TYPE_LABELS = Object.fromEntries(
  PLACE_TYPE_OPTIONS.map((option) => [option.id, option.label]),
);

const state = {
  map: null,
  markerClass: null,
  placeClass: null,
  searchRankPreference: null,
  infoWindow: null,
  origins: { a: null, b: null },
  originNames: { a: '', b: '' },
  originMarkers: { a: null, b: null },
  activeOrigin: 'a',
  pinMode: null,
  activePreset: null,
  placeType: 'coffee',
  travelMode: 'DRIVE',
  routingPreference: 'TRAFFIC_UNAWARE',
  polygons: [],
  placeMarkers: [],
  cachedIsochrones: null,
  lastPlacesCount: 0,
  selectedResultIndex: null,
  searchGeneration: 0,
};

const mobileSheetQuery = window.matchMedia('(max-width: 820px)');
const prefersLightQuery = window.matchMedia('(prefers-color-scheme: light)');

const elements = {
  panel: document.querySelector('.panel'),
  panelContent: document.querySelector('.panel-content'),
  mobileSheetBar: document.querySelector('.mobile-sheet-bar'),
  panelToggle: document.querySelector('#panel-toggle'),
  sheetSummary: document.querySelector('#sheet-summary'),
  sheetAction: document.querySelector('#sheet-action'),
  map: document.querySelector('#map'),
  status: document.querySelector('#status'),
  findButton: document.querySelector('#find-button'),
  locateButton: document.querySelector('#locate-button'),
  trafficToggle: document.querySelector('#traffic-toggle'),
  resultsCard: document.querySelector('#results-card'),
  results: document.querySelector('#results'),
  resultCount: document.querySelector('#result-count'),
  durationInput: document.querySelector('#duration-input'),
  durationLabel: document.querySelector('#duration-label'),
  searchSlots: {
    a: document.querySelector('#search-slot-a'),
    b: document.querySelector('#search-slot-b'),
  },
  originLabels: {
    a: document.querySelector('#origin-label-a'),
    b: document.querySelector('#origin-label-b'),
  },
  clearButtons: {
    a: document.querySelector('#clear-origin-a'),
    b: document.querySelector('#clear-origin-b'),
  },
};

function currentTheme() {
  return prefersLightQuery.matches ? 'light' : 'dark';
}

function setStatus(message, tone = 'neutral') {
  elements.status.textContent = message;
  elements.status.dataset.tone = tone;
  if (tone === 'error') {
    elements.status.setAttribute('role', 'alert');
    elements.status.setAttribute('aria-live', 'assertive');
  } else {
    elements.status.setAttribute('role', 'status');
    elements.status.setAttribute('aria-live', 'polite');
  }
}

function updateSheetBarLabels() {
  const mode = elements.panel.dataset.sheet || 'compact';
  const collapsed = mode === 'peek' && mobileSheetQuery.matches;
  const count = state.lastPlacesCount;

  if (count > 0) {
    elements.sheetSummary.textContent = `${count} ${count === 1 ? 'spot' : 'spots'} found`;
    elements.sheetAction.textContent = collapsed ? 'View list' : 'Map';
  } else {
    elements.sheetSummary.textContent = 'Meet in the Middle';
    elements.sheetAction.textContent = collapsed ? 'Show' : 'Hide';
  }

  elements.panelToggle.setAttribute('aria-expanded', String(!collapsed));
  elements.panelToggle.setAttribute(
    'aria-label',
    collapsed ? 'Show meeting controls and spots' : 'Collapse controls to map',
  );
}

function setMobileSheet(mode) {
  elements.panel.style.height = '';
  if (!mobileSheetQuery.matches) {
    elements.panel.dataset.sheet = 'expanded';
    elements.panelContent.inert = false;
    updateSheetBarLabels();
    return;
  }

  const nextMode = ['compact', 'expanded', 'peek'].includes(mode) ? mode : 'compact';
  elements.panel.dataset.sheet = nextMode;
  elements.panelContent.inert = nextMode === 'peek';
  updateSheetBarLabels();
}

function clearPolygons() {
  state.polygons.forEach((polygon) => polygon.setMap(null));
  state.polygons = [];
}

function clearPlaceMarkers() {
  state.infoWindow?.close();
  state.placeMarkers.forEach((marker) => { marker.map = null; });
  state.placeMarkers = [];
  state.selectedResultIndex = null;
}

function clearResults() {
  clearPlaceMarkers();
  state.lastPlacesCount = 0;
  elements.resultCount.textContent = '';
  elements.results.replaceChildren();
  elements.resultsCard.hidden = true;
  updateSheetBarLabels();
}

function updateFindButton() {
  elements.findButton.disabled = !(state.origins.a && state.origins.b);
}

function invalidateResults({ resetStatus = true } = {}) {
  state.searchGeneration += 1;
  state.cachedIsochrones = null;
  clearPolygons();
  clearResults();
  updateFindButton();
  if (resetStatus) {
    setStatus(state.origins.a && state.origins.b
      ? 'Ready to find shared spots.'
      : 'Pick a pair or add two starting points.');
  }
}

function syncPresetButtons() {
  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.preset === state.activePreset));
  });
}

function syncPinButtons() {
  document.querySelectorAll('[data-pin-origin]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.pinOrigin === state.pinMode));
  });
  if (state.map) {
    state.map.setOptions({ draggableCursor: state.pinMode ? 'crosshair' : null });
  }
}

function setActiveOrigin(originKey) {
  state.activeOrigin = originKey;
  document.querySelectorAll('[data-origin-control]').forEach((control) => {
    control.classList.toggle('is-active', control.dataset.originControl === originKey);
  });
}

function markerContent(label, className) {
  const marker = document.createElement('span');
  marker.className = className;
  marker.textContent = label;
  return marker;
}

function addMarkerContent(marker, content) {
  if (typeof marker.append === 'function') {
    marker.append(content);
  } else {
    marker.content = content;
  }
}

function createOriginMarker(originKey, position) {
  if (!state.markerClass || !state.map) return null;
  const marker = new state.markerClass({
    map: state.map,
    position,
    gmpDraggable: true,
    title: originKey === 'a' ? 'Person A starting point' : 'Person B starting point',
  });
  addMarkerContent(marker, markerContent(originKey.toUpperCase(), `origin-map-marker origin-map-marker-${originKey}`));
  marker.addListener('dragend', ({ latLng }) => {
    setOrigin(originKey, { lat: latLng.lat(), lng: latLng.lng() }, 'Dragged pin');
  });
  return marker;
}

function setOrigin(originKey, latLng, name = '', { invalidate = true, preservePreset = false } = {}) {
  if (!Number.isFinite(latLng.lat) || !Number.isFinite(latLng.lng)
    || latLng.lat < -90 || latLng.lat > 90 || latLng.lng < -180 || latLng.lng > 180) {
    setStatus('Choose a valid point on the map.', 'error');
    return;
  }

  state.origins[originKey] = latLng;
  state.originNames[originKey] = name;
  elements.originLabels[originKey].textContent = name || `${latLng.lat.toFixed(4)}, ${latLng.lng.toFixed(4)}`;
  elements.originLabels[originKey].hidden = false;
  elements.clearButtons[originKey].hidden = false;

  if (state.originMarkers[originKey]) {
    state.originMarkers[originKey].position = latLng;
  } else {
    state.originMarkers[originKey] = createOriginMarker(originKey, latLng);
  }

  state.pinMode = null;
  syncPinButtons();

  if (!preservePreset) {
    state.activePreset = null;
    syncPresetButtons();
  }

  setActiveOrigin(originKey === 'a' && !state.origins.b ? 'b' : originKey);
  if (invalidate) invalidateResults();
  else updateFindButton();
}

function clearOrigin(originKey) {
  state.origins[originKey] = null;
  state.originNames[originKey] = '';
  elements.originLabels[originKey].textContent = '';
  elements.originLabels[originKey].hidden = true;
  elements.clearButtons[originKey].hidden = true;

  const autocomplete = elements.searchSlots[originKey]?.querySelector('gmp-place-autocomplete');
  if (autocomplete && 'value' in autocomplete) {
    try { autocomplete.value = ''; } catch { /* ignore read-only value */ }
  }

  if (state.originMarkers[originKey]) {
    state.originMarkers[originKey].map = null;
    state.originMarkers[originKey] = null;
  }

  state.pinMode = null;
  syncPinButtons();
  state.activePreset = null;
  syncPresetButtons();
  setActiveOrigin(originKey);
  invalidateResults();
}

function togglePinMode(originKey) {
  if (!state.map) {
    setStatus('Map is not ready yet.', 'error');
    return;
  }
  state.pinMode = state.pinMode === originKey ? null : originKey;
  setActiveOrigin(originKey);
  syncPinButtons();
  if (state.pinMode) {
    setStatus(`Tap the map to drop Person ${originKey.toUpperCase()}'s pin.`);
    if (mobileSheetQuery.matches) setMobileSheet('peek');
  } else {
    setStatus(state.origins.a && state.origins.b
      ? 'Ready to find shared spots.'
      : 'Pick a pair or add two starting points.');
  }
}

function geometryOf(geoJson) {
  return geoJson.type === 'Feature' ? geoJson.geometry : geoJson;
}

function polygonCoordinates(geoJson) {
  const geometry = geometryOf(geoJson);
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

function geoJsonToPaths(geoJson) {
  return polygonCoordinates(geoJson)
    .map((polygon) => polygon.map((ring) => ring.map(([lng, lat]) => ({ lat, lng }))));
}

function extendBounds(bounds, geoJson) {
  polygonCoordinates(geoJson).flat(2).forEach(([lng, lat]) => bounds.extend({ lat, lng }));
}

function drawTravelArea(geoJson, originKey) {
  geoJsonToPaths(geoJson).forEach((paths) => {
    const polygon = new google.maps.Polygon({
      paths,
      map: state.map,
      strokeColor: ORIGIN_COLORS[originKey],
      strokeOpacity: 0.95,
      strokeWeight: 2.25,
      fillColor: ORIGIN_COLORS[originKey],
      fillOpacity: 0.2,
      zIndex: originKey === 'a' ? 2 : 1,
    });
    state.polygons.push(polygon);
  });
}

async function requestIsochrone(origin) {
  const minutes = Number(elements.durationInput.value);
  const response = await fetch('/api/isochrones', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      location: { latitude: origin.lat, longitude: origin.lng },
      travelDuration: `${minutes * 60}s`,
      travelMode: state.travelMode,
      travelDirection: 'FROM',
      routingPreference: state.travelMode === 'DRIVE' ? state.routingPreference : 'TRAFFIC_UNAWARE',
      enableSmoothing: true,
      polygonFidelity: 'MEDIUM',
    }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error?.message || payload.error || 'Could not calculate travel areas.');
  return payload.isochrone.geoJson;
}

function placeLocation(place) {
  if (!place.location) return null;
  return { lat: place.location.lat(), lng: place.location.lng() };
}

function openPlaceDetails(place, marker, shouldFocus = false) {
  state.infoWindow.setContent(createPlaceDetailsContent(place, document, { theme: currentTheme() }));
  state.infoWindow.open({ map: state.map, anchor: marker, shouldFocus });
}

function selectResult(index) {
  state.selectedResultIndex = index;
  elements.results.querySelectorAll('.place-result').forEach((card, cardIndex) => {
    card.classList.toggle('is-selected', cardIndex === index);
  });
  elements.results.querySelectorAll('[data-result-index]').forEach((button) => {
    if (Number(button.dataset.resultIndex) === index) {
      button.setAttribute('aria-current', 'true');
    } else {
      button.removeAttribute('aria-current');
    }
  });
}

function createExternalLinkIcon() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path1.setAttribute('d', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6');
  const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  poly.setAttribute('points', '15 3 21 3 21 9');
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', '10');
  line.setAttribute('y1', '14');
  line.setAttribute('x2', '21');
  line.setAttribute('y2', '3');

  svg.append(path1, poly, line);
  return svg;
}

function showPlace(place, index) {
  const location = placeLocation(place);
  if (!location) return;

  const marker = new state.markerClass({
    map: state.map,
    position: location,
    title: place.displayName || `Spot ${index + 1}`,
  });
  addMarkerContent(marker, markerContent(String(index + 1), 'place-map-marker'));
  marker.addListener('click', () => {
    state.map.panTo(location);
    openPlaceDetails(place, marker);
    selectResult(index);
    if (!elements.panelContent.inert) {
      document.querySelector(`[data-result-index="${index}"]`)?.focus();
    }
  });
  state.placeMarkers.push(marker);

  const card = document.createElement('article');
  card.className = 'place-result';
  const main = document.createElement('button');
  main.className = 'place-result-main';
  main.type = 'button';
  main.dataset.resultIndex = String(index);
  main.addEventListener('click', () => {
    selectResult(index);
    state.map.panTo(location);
    state.map.setZoom(Math.max(state.map.getZoom() || 12, 14));
    if (mobileSheetQuery.matches) setMobileSheet('peek');
    openPlaceDetails(place, marker, true);
  });

  const number = document.createElement('span');
  number.className = 'result-number';
  number.textContent = String(index + 1);
  const copy = document.createElement('span');
  const title = document.createElement('strong');
  title.textContent = place.displayName || 'Shared spot';
  const detail = document.createElement('span');
  detail.textContent = [place.primaryTypeDisplayName, place.formattedAddress].filter(Boolean).join(' · ');
  copy.append(title, detail);
  main.append(number, copy);
  card.append(main);

  if (place.googleMapsURI) {
    const label = `Open ${place.displayName || 'place'} in Google Maps`;
    const link = document.createElement('a');
    link.className = 'place-external-link';
    link.href = place.googleMapsURI;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', label);
    link.title = label;
    link.append(createExternalLinkIcon());
    card.append(link);
  }
  elements.results.append(card);
}

function renderPlaces(places) {
  clearPlaceMarkers();
  elements.results.replaceChildren();
  state.lastPlacesCount = places.length;

  if (!places.length) {
    elements.resultCount.textContent = '';
    elements.resultsCard.hidden = true;
    updateSheetBarLabels();
    return;
  }

  elements.resultsCard.hidden = false;
  elements.resultCount.textContent = `${places.length} ${places.length === 1 ? 'spot' : 'spots'}`;

  const shortlistUrl = buildMapsShortlistUrl(places.map((p) => p.id));
  if (shortlistUrl) {
    const bar = document.createElement('div');
    bar.className = 'shortlist-bar';
    const link = document.createElement('a');
    link.className = 'shortlist-action';
    link.href = shortlistUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = places.length > 1
      ? `Open all ${places.length} in Google Maps`
      : 'Open in Google Maps';
    bar.append(link);
    elements.results.append(bar);
  }

  places.forEach(showPlace);
  updateSheetBarLabels();
}

async function searchSharedPlaces(firstGeoJson, secondGeoJson) {
  const center = midpoint(state.origins.a, state.origins.b);
  const request = {
    fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI', 'primaryTypeDisplayName'],
    locationRestriction: {
      center,
      radius: nearbySearchRadius(state.origins.a, state.origins.b),
    },
    includedPrimaryTypes: PLACE_TYPES[state.placeType],
    maxResultCount: 20,
    rankPreference: state.searchRankPreference.POPULARITY,
    internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
  };
  const { places } = await state.placeClass.searchNearby(request);
  return (places || []).filter((place) => {
    const location = placeLocation(place);
    return location
      && containsLocation(firstGeoJson, location)
      && containsLocation(secondGeoJson, location);
  }).slice(0, 6);
}

function fitOverlapBounds(firstGeoJson, secondGeoJson) {
  const bounds = new google.maps.LatLngBounds();
  extendBounds(bounds, firstGeoJson);
  extendBounds(bounds, secondGeoJson);
  const padding = mobileSheetQuery.matches
    ? { top: 68, right: 24, bottom: 112, left: 24 }
    : { top: 48, right: 48, bottom: 48, left: 48 };
  state.map.fitBounds(bounds, padding);
}

async function refreshPlacesFromCache() {
  if (!state.cachedIsochrones || !state.origins.a || !state.origins.b || !state.placeClass) return;
  const { firstGeoJson, secondGeoJson, minutes } = state.cachedIsochrones;
  const generation = ++state.searchGeneration;
  const categoryLabel = (PLACE_TYPE_LABELS[state.placeType] || 'spots').toLowerCase();

  clearPlaceMarkers();
  setStatus(`Finding ${categoryLabel} inside the overlap…`);

  try {
    const places = await searchSharedPlaces(firstGeoJson, secondGeoJson);
    if (generation !== state.searchGeneration) return;
    renderPlaces(places);
    setStatus(
      places.length
        ? `Found ${places.length} ${places.length === 1 ? 'spot' : 'spots'} inside both ${minutes}-min travel areas.`
        : `No ${categoryLabel} found inside both travel areas. Try more time or another category.`,
      places.length ? 'success' : 'neutral',
    );
  } catch (error) {
    if (generation !== state.searchGeneration) return;
    clearResults();
    setStatus(error.message || 'Could not load spots.', 'error');
  }
}

async function findMeetingPlaces() {
  if (!state.origins.a || !state.origins.b) return;
  if (!state.map || !state.placeClass || !state.searchRankPreference) {
    setStatus('Map is not ready yet. Check your API key configuration.', 'error');
    return;
  }

  const generation = ++state.searchGeneration;
  const minutes = Number(elements.durationInput.value);
  elements.findButton.disabled = true;
  state.cachedIsochrones = null;
  clearPolygons();
  clearResults();
  setStatus('Calculating both travel areas…');

  try {
    const [firstGeoJson, secondGeoJson] = await Promise.all([
      requestIsochrone(state.origins.a),
      requestIsochrone(state.origins.b),
    ]);
    if (generation !== state.searchGeneration) return;

    state.cachedIsochrones = { firstGeoJson, secondGeoJson, minutes };
    drawTravelArea(firstGeoJson, 'a');
    drawTravelArea(secondGeoJson, 'b');

    if (mobileSheetQuery.matches) {
      setMobileSheet('peek');
    }
    fitOverlapBounds(firstGeoJson, secondGeoJson);

    setStatus(`Finding ${(PLACE_TYPE_LABELS[state.placeType] || 'spots').toLowerCase()} inside the overlap…`);
    const places = await searchSharedPlaces(firstGeoJson, secondGeoJson);
    if (generation !== state.searchGeneration) return;

    renderPlaces(places);
    setStatus(
      places.length
        ? `Found ${places.length} ${places.length === 1 ? 'spot' : 'spots'} inside both ${minutes}-min travel areas.`
        : 'The travel areas do not share a matching spot yet. Try more time or another category.',
      places.length ? 'success' : 'neutral',
    );
  } catch (error) {
    if (generation !== state.searchGeneration) return;
    state.cachedIsochrones = null;
    clearResults();
    setStatus(error.message || 'The meeting search could not finish.', 'error');
  } finally {
    if (generation === state.searchGeneration) updateFindButton();
  }
}

function applyStarterPair(presetId) {
  const pair = STARTER_PAIRS.find((item) => item.id === presetId);
  if (!pair) return;

  state.activePreset = pair.id;
  syncPresetButtons();
  setOrigin('a', { lat: pair.a.lat, lng: pair.a.lng }, pair.a.name, { invalidate: false, preservePreset: true });
  setOrigin('b', { lat: pair.b.lat, lng: pair.b.lng }, pair.b.name, { invalidate: false, preservePreset: true });
  findMeetingPlaces();
}

async function attachPlaceSearch(originKey, PlaceAutocompleteElement) {
  try {
    const autocomplete = new PlaceAutocompleteElement({
      internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
    });
    autocomplete.id = `place-search-${originKey}`;
    autocomplete.placeholder = originKey === 'a' ? 'Search start for A' : 'Search start for B';
    autocomplete.setAttribute('aria-label', originKey === 'a' ? 'Person A starting place' : 'Person B starting place');
    elements.searchSlots[originKey].append(autocomplete);
    autocomplete.addEventListener('gmp-select', async ({ placePrediction }) => {
      try {
        const place = placePrediction.toPlace();
        await place.fetchFields({ fields: ['location', 'displayName'] });
        if (!place.location) return;
        const latLng = { lat: place.location.lat(), lng: place.location.lng() };
        state.map.panTo(latLng);
        setOrigin(originKey, latLng, place.displayName || 'Selected place');
      } catch (error) {
        console.warn(`Place lookup failed for origin ${originKey}:`, error);
        setStatus('Could not read that place. Try another or drop a pin.', 'error');
      }
    });
  } catch (error) {
    console.warn(`Place search unavailable for origin ${originKey}:`, error);
    const fallback = document.createElement('p');
    fallback.className = 'search-fallback';
    fallback.textContent = 'Search unavailable. Use Drop pin or tap the map.';
    elements.searchSlots[originKey].append(fallback);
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
    setOrigin('a', latLng, 'Current location');
    state.map?.panTo(latLng);
    state.map?.setZoom(12);
    elements.locateButton.disabled = false;
  }, (error) => {
    const message = error.code === error.PERMISSION_DENIED
      ? 'Location access was declined. Search or drop a pin instead.'
      : 'Your location is unavailable right now. Search or drop a pin instead.';
    setStatus(message, 'error');
    elements.locateButton.disabled = false;
  }, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 });
}

function bindSheetGestures() {
  let suppressClick = false;
  let dragging = false;
  let moved = false;
  let startY = 0;
  let startHeight = 0;

  elements.mobileSheetBar.addEventListener('pointerdown', (event) => {
    if (!mobileSheetQuery.matches || event.button > 0) return;
    dragging = true;
    moved = false;
    startY = event.clientY;
    startHeight = elements.panel.getBoundingClientRect().height;
  });

  window.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const deltaY = startY - event.clientY;
    if (!moved && Math.abs(deltaY) > 6) {
      moved = true;
      elements.panel.classList.add('is-dragging');
    }
    if (!moved) return;
    const maxSheet = Math.min(window.innerHeight * 0.78, 660);
    const nextHeight = Math.max(64, Math.min(maxSheet, startHeight + deltaY));
    elements.panel.style.height = `${nextHeight}px`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    elements.panel.classList.remove('is-dragging');
    if (!moved) return;
    moved = false;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);

    const finalHeight = elements.panel.getBoundingClientRect().height;
    if (finalHeight < 130) {
      setMobileSheet('peek');
    } else if (finalHeight > window.innerHeight * 0.56) {
      setMobileSheet('expanded');
    } else {
      setMobileSheet('compact');
    }
  };

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  elements.panelToggle.addEventListener('click', () => {
    if (suppressClick) return;
    const current = elements.panel.dataset.sheet || 'compact';
    if (current === 'peek') {
      setMobileSheet(state.lastPlacesCount > 0 ? 'expanded' : 'compact');
      if (state.lastPlacesCount > 0) {
        elements.resultsCard.scrollIntoView({ block: 'nearest' });
      }
    } else {
      setMobileSheet('peek');
    }
  });
}

function bindUi() {
  bindSheetGestures();
  mobileSheetQuery.addEventListener('change', () => {
    setMobileSheet(mobileSheetQuery.matches ? 'compact' : 'expanded');
  });

  elements.locateButton.addEventListener('click', useCurrentLocation);
  elements.findButton.addEventListener('click', findMeetingPlaces);

  document.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => applyStarterPair(button.dataset.preset));
  });

  document.querySelectorAll('[data-pin-origin]').forEach((button) => {
    button.addEventListener('click', () => togglePinMode(button.dataset.pinOrigin));
  });

  document.querySelectorAll('[data-clear-origin]').forEach((button) => {
    button.addEventListener('click', () => clearOrigin(button.dataset.clearOrigin));
  });

  document.querySelectorAll('[data-place-type]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextType = button.dataset.placeType;
      if (state.placeType === nextType) return;
      state.placeType = nextType;
      document.querySelectorAll('[data-place-type]').forEach((item) => {
        item.setAttribute('aria-pressed', String(item.dataset.placeType === nextType));
      });
      if (state.cachedIsochrones && state.origins.a && state.origins.b) {
        refreshPlacesFromCache();
      }
    });
  });

  document.querySelectorAll('[data-travel-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextMode = button.dataset.travelMode;
      if (state.travelMode === nextMode) return;
      state.travelMode = nextMode;
      document.querySelectorAll('[data-travel-mode]').forEach((item) => {
        item.setAttribute('aria-pressed', String(item.dataset.travelMode === nextMode));
      });
      const driving = nextMode === 'DRIVE';
      elements.trafficToggle.hidden = !driving;
      if (!driving) {
        state.routingPreference = 'TRAFFIC_UNAWARE';
        elements.trafficToggle.setAttribute('aria-pressed', 'false');
      }
      invalidateResults();
    });
  });

  elements.trafficToggle.addEventListener('click', () => {
    const enabled = state.routingPreference !== 'TRAFFIC_AWARE';
    state.routingPreference = enabled ? 'TRAFFIC_AWARE' : 'TRAFFIC_UNAWARE';
    elements.trafficToggle.setAttribute('aria-pressed', String(enabled));
    invalidateResults();
  });

  elements.durationInput.addEventListener('input', () => {
    elements.durationLabel.textContent = `${elements.durationInput.value} min`;
  });
  elements.durationInput.addEventListener('change', () => invalidateResults());
}

async function initMap() {
  if (!API_KEY) {
    setStatus('Set VITE_GMP_API_KEY to load Google Maps and Places.', 'error');
    return;
  }

  setOptions({ key: API_KEY, v: 'weekly', authReferrerPolicy: 'origin' });
  let PlaceAutocompleteElement;
  try {
    const [mapsLibrary, coreLibrary, { AdvancedMarkerElement }, placesLibrary] = await Promise.all([
      importLibrary('maps'),
      importLibrary('core'),
      importLibrary('marker'),
      importLibrary('places'),
    ]);
    const { Map, InfoWindow } = mapsLibrary;
    const ControlPosition = mapsLibrary?.ControlPosition
      ?? coreLibrary?.ControlPosition
      ?? globalThis.google?.maps?.ControlPosition;
    const topRight = ControlPosition?.TOP_RIGHT;
    state.markerClass = AdvancedMarkerElement;
    state.placeClass = placesLibrary.Place;
    state.searchRankPreference = placesLibrary.SearchNearbyRankPreference;
    PlaceAutocompleteElement = placesLibrary.PlaceAutocompleteElement;
    state.infoWindow = new InfoWindow();
    state.map = new Map(elements.map, {
      center: DEFAULT_CENTER,
      zoom: 10,
      mapId: '9e6b48a5b3653026f9d7556d',
      colorScheme: currentTheme() === 'light' ? 'LIGHT' : 'DARK',
      clickableIcons: false,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: true,
      ...(topRight != null ? { zoomControlOptions: { position: topRight } } : {}),
      internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
    });
  } catch (error) {
    console.error('Google Maps failed to load:', error);
    setStatus('Google Maps failed to load. Check the browser key and enabled APIs.', 'error');
    return;
  }

  state.map.addListener('click', ({ latLng }) => {
    const coords = { lat: latLng.lat(), lng: latLng.lng() };
    if (state.pinMode) {
      setOrigin(state.pinMode, coords, 'Dropped pin');
      return;
    }
    if (!state.origins.a) {
      setOrigin('a', coords, 'Dropped pin');
      return;
    }
    if (!state.origins.b) {
      setOrigin('b', coords, 'Dropped pin');
    }
  });

  await Promise.all([
    attachPlaceSearch('a', PlaceAutocompleteElement),
    attachPlaceSearch('b', PlaceAutocompleteElement),
  ]);
}

bindUi();
setMobileSheet(mobileSheetQuery.matches ? 'compact' : 'expanded');
initMap().catch((error) => {
  console.error('Initialization failed:', error);
  setStatus(`Initialization failed: ${error.message}`, 'error');
});
