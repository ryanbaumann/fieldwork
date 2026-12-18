function placeDetailsStyle(theme = 'dark') {
  const isLight = theme === 'light';
  return [
    'width: min(340px, calc(100vw - 48px))',
    'height: min(420px, calc(100dvh - 190px))',
    'border: 0',
    `color-scheme: ${isLight ? 'light' : 'dark'}`,
    'font-family: inherit',
    `--gmp-mat-color-surface: ${isLight ? '#ffffff' : '#0c1322'}`,
    `--gmp-mat-color-on-surface: ${isLight ? '#0f172a' : '#f8fafc'}`,
    `--gmp-mat-color-on-surface-variant: ${isLight ? '#475569' : '#94a3b8'}`,
    `--gmp-mat-color-primary: ${isLight ? '#0e7490' : '#22d3ee'}`,
  ].join('; ');
}

export function createPlaceDetailsContent(place, documentRef = document, options = {}) {
  const details = documentRef.createElement('gmp-place-details');
  details.setAttribute('internal-usage-attribution-ids', 'gmp_git_agentskills_v1');
  details.setAttribute('aria-label', `Details for ${place.displayName || 'meeting place'}`);
  details.style.cssText = placeDetailsStyle(options.theme);

  const request = documentRef.createElement('gmp-place-details-place-request');
  request.place = place;
  const content = documentRef.createElement('gmp-place-all-content');
  details.append(request, content);
  return details;
}
