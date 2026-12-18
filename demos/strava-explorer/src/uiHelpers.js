// strava-explorer/src/uiHelpers.js

import { FEET_PER_METER } from './units.js';

export const FEATURED_DEMO_ACTIVITY_ID = 'demo-alpine-ride';

export const INTERACTIVE_TARGET_SELECTOR = 'button, a, summary, input, select, textarea, [role="button"], [role="radio"]';

export const CAMERA_PRESETS = {
    close: { height: 65, range: 420, tilt: 70 },
    scenic: { height: 130, range: 780, tilt: 58 },
    overhead: { height: 260, range: 1500, tilt: 42 }
};

/**
 * Returns true when a global Space keydown event originated inside an interactive
 * control that natively handles Space activation or text input.
 * @param {EventTarget|null|undefined} target
 * @returns {boolean}
 */
export function shouldIgnoreGlobalSpaceKey(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(target.closest(INTERACTIVE_TARGET_SELECTOR));
}

/**
 * Resolve which bundled demo route ID to auto-load on first paint.
 * Falls back to the featured Alpine Ride route when the URL parameter is missing or unknown.
 * @param {string|null|undefined} urlActivityId
 * @param {Array<object>} demoList
 * @returns {string}
 */
export function resolveInitialDemoRouteId(urlActivityId, demoList = []) {
    if (typeof urlActivityId === 'string' && urlActivityId.startsWith('demo-')) {
        const match = demoList.find((item) => (item.id_str ?? item.id) === urlActivityId);
        if (match) return urlActivityId;
    }
    const featured = demoList.find((item) => (item.id_str ?? item.id) === FEATURED_DEMO_ACTIVITY_ID);
    if (featured) return FEATURED_DEMO_ACTIVITY_ID;
    const first = demoList[0];
    return first ? String(first.id_str ?? first.id) : FEATURED_DEMO_ACTIVITY_ID;
}

/**
 * Format a camera length setting (height or range in meters) in ft or m.
 * @param {number} meters
 * @param {boolean} useImperial
 * @returns {string}
 */
export function formatCameraLength(meters, useImperial) {
    const safeMeters = Number.isFinite(meters) ? meters : 0;
    if (useImperial) {
        return `${Math.round(safeMeters * FEET_PER_METER)} ft`;
    }
    return `${Math.round(safeMeters)} m`;
}

/**
 * Return the preset key ('close' | 'scenic' | 'overhead') matching settings, or null.
 * @param {{ height?: number, range?: number, tilt?: number }|null|undefined} settings
 * @returns {'close'|'scenic'|'overhead'|null}
 */
export function matchingCameraPreset(settings) {
    if (!settings) return null;
    for (const [key, preset] of Object.entries(CAMERA_PRESETS)) {
        if (
            Math.round(settings.height) === preset.height
            && Math.round(settings.range) === preset.range
            && Math.round(settings.tilt) === preset.tilt
        ) {
            return key;
        }
    }
    return null;
}
