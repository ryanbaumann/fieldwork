export const AIR_QUALITY_HOST = 'https://airquality.googleapis.com/v1';

export const LAYERS = {
  US_AQI: {
    label: 'US AQI',
    indexCode: 'usa_epa',
    gradient: 'linear-gradient(90deg, #00e400, #ffff00, #ff7e00, #ff0000, #8f3f97, #7e0023)',
    min: '0 · Good',
    max: '301+ · Hazardous',
    ariaLabel: 'US AQI color scale from 0 Good to 301+ Hazardous',
  },
  PM25_INDIGO_PERSIAN: {
    label: 'PM2.5',
    indexCode: 'usa_epa',
    gradient: 'linear-gradient(90deg, #0e7a0d, #ffde33, #ff9933, #cc0033, #660099, #7e0023)',
    min: 'Lower PM2.5',
    max: 'Higher PM2.5',
    ariaLabel: 'PM2.5 concentration scale from Lower PM2.5 to Higher PM2.5',
  },
  UAQI_RED_GREEN: {
    label: 'Universal',
    indexCode: 'uaqi',
    gradient: 'linear-gradient(90deg, #d7191c, #f07c26, #f7d038, #a6d96a, #1a9641)',
    min: '0 · Poor',
    max: '100 · Excellent',
    ariaLabel: 'Universal AQI color scale from 0 Poor to 100 Excellent',
  },
};

export function heatmapTileUrl(mapType, coordinate, zoom, apiKey) {
  const limit = 2 ** zoom;
  if (!LAYERS[mapType] || zoom < 0 || zoom > 16 || coordinate.y < 0 || coordinate.y >= limit) return null;
  const x = ((coordinate.x % limit) + limit) % limit;
  return `${AIR_QUALITY_HOST}/mapTypes/${mapType}/heatmapTiles/${zoom}/${x}/${coordinate.y}?key=${apiKey}`;
}

export function rgbFromApiColor(color = {}) {
  const channel = (value) => Math.max(0, Math.min(255, Math.round((value || 0) * 255)));
  return { red: channel(color.red), green: channel(color.green), blue: channel(color.blue) };
}

export function relativeLuminance({ red, green, blue }) {
  const toLinear = (channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue);
}

export function readableTextColor(color) {
  return relativeLuminance(color) > 0.179 ? '#08111f' : '#ffffff';
}
