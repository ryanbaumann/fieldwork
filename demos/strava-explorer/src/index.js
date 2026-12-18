import './style.css';
import { installAnalytics } from '../../shared/analytics.mjs';
import * as strava from './strava.js';
import * as gmp from './gmp.js';
import { readUrlState as readUrlStateImpl, buildUrlParams } from './urlState.js';
import { demoActivities } from './demoData.js';
import {
    CAMERA_PRESETS,
    shouldIgnoreGlobalSpaceKey,
    resolveInitialDemoRouteId,
    formatCameraLength,
    matchingCameraPreset
} from './uiHelpers.js';
import {
    playFollowCamera,
    pauseFollowCamera,
    stopFollowCamera,
    setFollowCameraProgress,
    setFollowCameraSpeed,
    setTourSettings,
    getTourSettings,
    registerTourCallbacks,
    getTourState,
    loadTourRoute,
    clearTourRoute
} from './followCamera.js';
import { debug, warn, error } from './log.js';
import { toLatLngLiteral } from './latlng.js';
import { haversineKm } from './geo.js';
import { formatDistance, formatElevation, formatDuration, MILES_PER_KM, FEET_PER_METER } from './units.js';
import { normalizeSportType } from './activityIcons.js';
import { athleteAvatarUrl } from './photoUrl.js';

installAnalytics(import.meta.env.VITE_ANALYTICS_MEASUREMENT_ID);

// --- Module-Level State ---
let currentActivityId = null;
let currentRouteCoords = null;
let currentActivityElevations = [];
let demoMode = false;

let allActivities = [];
let selectedSportFilter = 'all';
let useImperial = true;
let currentActivityData = null;
let theaterModeActive = false;
let keyboardModalOpen = false;
let lastFocusedBeforeModal = null;
let currentSheetState = 'peek';
let initialUrlCameraOverrides = null;

// --- DOM Element References ---
let cameraStatusEl, fitRouteButton, orbitRouteButton;
let mapHost, loadingIndicator, loadingText, errorMessageDiv, statsContainer, activityNameEl, activityDistEl, activityTimeEl, activityElevEl;
let selectList, activityFilterDiv, demoRouteBar, startDateInput, endDateInput, activityCountInput, fetchFilteredButton;
let athleteBar, footerAthleteInfo, footerProfileImg, footerProfileName, logoutButton, stravaConnectButton, sidebarFooter;
let shareHud;

// Tour Player DOM elements
let tourScrubber, tourPlayBtn, tourStopBtn, playIcon, pauseIcon, tourDistanceElapsed, tourDistanceTotal;
let tourHeightSlider, tourHeightValue, tourRangeSlider, tourRangeValue, tourTiltSlider, tourTiltValue, tourSmoothnessSlider, tourSmoothnessValue, followCameraSpeedSlider, followCameraSpeedValue;

// Elevation Profile DOM elements
let elevationProfileContainer, elevationPlaceholder, elevationSvg, elevationHoverLine, elevationProgressLine, elevationHoverDot, elevationTooltip;

// Interactive UI elements
let unitToggleMetricBtn, unitToggleImperialBtn, activitySearchInput, sportChipsContainer;
let theaterToggleBtn, theaterPill, theaterExpandBtn, theaterPlayBtn, theaterStopBtn, theaterReadout, theaterPlayIcon, theaterPauseIcon;
let openShortcutsBtn, closeShortcutsBtn;

// --- Utility Functions ---
function showLoading(isLoading, text = 'Loading...') {
    if (!loadingIndicator || !loadingText) return;
    loadingText.textContent = text;
    loadingIndicator.style.display = isLoading ? 'flex' : 'none';
    if (isLoading) showError('');
    const isList = text.includes('activities') && !text.includes('details') && !text.includes('Processing');
    toggleListSkeleton(isLoading && isList);
}

function showError(message) {
    if (!errorMessageDiv) return;

    if (message && (message.includes('429') || message.includes('Rate Limit') || message.includes('rate limit'))) {
        showToast('Strava rate limit reached. Try again in ~15 min.', 'error', 6000);
        message = 'Strava rate limit reached. Please wait ~15 minutes before making another request.';
    }

    errorMessageDiv.textContent = message || '';
    errorMessageDiv.style.display = message ? 'block' : 'none';
    if (message) showLoading(false);
}

function toggleListSkeleton(show) {
    if (show && selectList) {
        selectList.innerHTML = '<option disabled selected>Loading activities...</option>';
    }
}

function readUrlState() {
    return readUrlStateImpl(window.location.search);
}

function updateUrlState() {
    let settings = null;
    try {
        settings = getTourSettings();
    } catch (e) {
        warn('Could not read tour settings for URL state:', e);
    }

    const state = {
        startDate: !demoMode && startDateInput?.value ? startDateInput.value : null,
        endDate: !demoMode && endDateInput?.value ? endDateInput.value : null,
        count: !demoMode && activityCountInput?.value ? parseInt(activityCountInput.value, 10) : null,
        activityId: currentActivityId,
        cameraHeight: settings?.height,
        cameraRange: settings?.range,
        cameraTilt: settings?.tilt,
        cameraSmoothness: settings?.smoothness,
        cameraSpeed: followCameraSpeedSlider ? parseFloat(followCameraSpeedSlider.value) : null,
        units: useImperial ? 'imperial' : 'metric'
    };

    const queryString = buildUrlParams(state, window.location.search);
    const newUrl = window.location.pathname + (queryString ? `?${queryString}` : '');
    window.history.replaceState({}, document.title, newUrl);
}

function updateShareHudVisibility() {
    if (!shareHud) return;
    const hasRoute = Boolean(currentActivityData || currentRouteCoords);
    if (hasRoute && !theaterModeActive) {
        shareHud.classList.remove('hidden');
    } else {
        shareHud.classList.add('hidden');
    }
}

function updateFooterVisibility() {
    if (!sidebarFooter) return;
    const linksRow = document.getElementById('footer-links-row');
    const hasVisibleAthlete = athleteBar && !athleteBar.classList.contains('hidden');
    const hasVisibleLinks = linksRow && !linksRow.classList.contains('hidden');
    sidebarFooter.classList.toggle('hidden', !hasVisibleAthlete && !hasVisibleLinks);
}

// --- Toast Notification System ---
function showToast(message, type = 'info', duration = 4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'pointer-events-auto flex items-center justify-between p-3 rounded-xl border text-xs font-semibold panel-surface transition-all duration-300 translate-y-2 opacity-0';

    let icon = '';
    if (type === 'error') {
        toast.classList.add('border-red-500/40', 'text-red-200');
        icon = `
            <svg aria-hidden="true" class="w-4 h-4 text-red-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
        `;
    } else if (type === 'success') {
        toast.classList.add('border-emerald-500/40', 'text-emerald-200');
        icon = `
            <svg aria-hidden="true" class="w-4 h-4 text-emerald-400 mr-2 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
        `;
    } else {
        toast.classList.add('border-blue-500/40', 'text-blue-200');
        icon = `
            <svg aria-hidden="true" class="w-4 h-4 text-blue-300 mr-2 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
        `;
    }

    toast.innerHTML = `
        <div class="flex items-center min-w-0">
            ${icon}
            <span class="toast-message"></span>
        </div>
        <button type="button" class="ml-3 text-slate-300 hover:text-white p-1 rounded-md min-h-[44px] min-w-[44px] flex items-center justify-center flex-shrink-0" aria-label="Close notification">
            <svg aria-hidden="true" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
        </button>
    `;
    toast.querySelector('.toast-message').textContent = String(message ?? '');

    container.appendChild(toast);

    window.requestAnimationFrame(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
    });

    const closeToast = () => {
        toast.classList.remove('translate-y-0', 'opacity-100');
        toast.classList.add('translate-y-2', 'opacity-0');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        }, { once: true });
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 350);
    };

    toast.querySelector('button').addEventListener('click', closeToast);

    if (duration > 0) {
        setTimeout(closeToast, duration);
    }
}

// --- Share Button ---
function setupShareButton() {
    shareHud = document.getElementById('share-hud');
    const shareUrlButton = document.getElementById('share-url-button');
    const shareTooltip = document.getElementById('share-tooltip');
    if (!shareUrlButton || !shareTooltip) return;

    const showCopiedFeedback = () => {
        showToast('Link copied to clipboard.', 'success');
        shareTooltip.classList.remove('opacity-0');
        shareTooltip.classList.add('opacity-100');
        setTimeout(() => {
            shareTooltip.classList.remove('opacity-100');
            shareTooltip.classList.add('opacity-0');
        }, 2000);
    };

    const fallbackShare = (url) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(showCopiedFeedback).catch((err) => {
                error('Failed to copy URL:', err);
                showToast('Failed to copy link.', 'error');
            });
            return;
        }
        const textArea = document.createElement('textarea');
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            showCopiedFeedback();
        } catch {
            showToast('Failed to copy link.', 'error');
        }
        document.body.removeChild(textArea);
    };

    shareUrlButton.addEventListener('click', async () => {
        updateUrlState();
        const url = window.location.href;
        const shareData = {
            title: 'Strava 3D Explorer',
            text: 'Check out this 3D activity route tour.',
            url
        };

        if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
            try {
                await navigator.share(shareData);
                showToast('Tour shared.', 'success');
            } catch (err) {
                if (err.name !== 'AbortError') {
                    error('Error calling navigator.share:', err);
                    fallbackShare(url);
                }
            }
        } else {
            fallbackShare(url);
        }
    });
}

// --- Keyboard Shortcuts Modal & Listeners ---
function openKeyboardModal() {
    const modal = document.getElementById('shortcuts-modal');
    if (!modal || keyboardModalOpen) return;
    lastFocusedBeforeModal = document.activeElement;
    keyboardModalOpen = true;
    modal.classList.remove('hidden');
    closeShortcutsBtn?.focus();
}

function closeKeyboardModal() {
    const modal = document.getElementById('shortcuts-modal');
    if (!modal || !keyboardModalOpen) return;
    keyboardModalOpen = false;
    modal.classList.add('hidden');
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function' && document.contains(lastFocusedBeforeModal)) {
        lastFocusedBeforeModal.focus();
    } else {
        openShortcutsBtn?.focus();
    }
    lastFocusedBeforeModal = null;
}

function toggleKeyboardModal() {
    if (keyboardModalOpen) {
        closeKeyboardModal();
    } else {
        openKeyboardModal();
    }
}

function setupKeyboardShortcuts() {
    const modal = document.getElementById('shortcuts-modal');
    openShortcutsBtn = document.getElementById('open-shortcuts-btn');
    closeShortcutsBtn = document.getElementById('close-shortcuts-btn');

    openShortcutsBtn?.addEventListener('click', openKeyboardModal);
    closeShortcutsBtn?.addEventListener('click', closeKeyboardModal);

    modal?.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeKeyboardModal();
        }
    });

    window.addEventListener('keydown', (e) => {
        if (keyboardModalOpen) {
            if (e.key === 'Escape' || e.key === 'Esc' || e.key === '?') {
                e.preventDefault();
                closeKeyboardModal();
                return;
            }
            if (e.key === 'Tab') {
                e.preventDefault();
                closeShortcutsBtn?.focus();
                return;
            }
            return;
        }

        const isTypingInForm = Boolean(
            e.target?.closest?.('input, select, textarea')
            || ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)
        );
        if (isTypingInForm) {
            return;
        }

        if (e.key === 'Escape' || e.key === 'Esc') {
            if (theaterModeActive) {
                toggleTheaterMode(false);
            }
        } else if (e.key === ' ') {
            if (shouldIgnoreGlobalSpaceKey(e.target) || shouldIgnoreGlobalSpaceKey(document.activeElement)) {
                return;
            }
            e.preventDefault();
            if (currentRouteCoords && gmp.isMapReady()) {
                const state = getTourState();
                if (state.active) {
                    pauseFollowCamera();
                } else {
                    playFollowCamera(currentRouteCoords);
                }
            }
        } else if (e.key === 'ArrowLeft') {
            if (e.target?.closest?.('input, select, textarea')) return;
            e.preventDefault();
            if (currentRouteCoords && gmp.isMapReady()) {
                const state = getTourState();
                const newProgress = Math.max(0, state.progress - 0.02);
                setFollowCameraProgress(newProgress);
                if (tourScrubber) tourScrubber.value = Math.round(newProgress * 1000);
            }
        } else if (e.key === 'ArrowRight') {
            if (e.target?.closest?.('input, select, textarea')) return;
            e.preventDefault();
            if (currentRouteCoords && gmp.isMapReady()) {
                const state = getTourState();
                const newProgress = Math.min(1, state.progress + 0.02);
                setFollowCameraProgress(newProgress);
                if (tourScrubber) tourScrubber.value = Math.round(newProgress * 1000);
            }
        } else if (e.key === 'f' || e.key === 'F') {
            if (currentRouteCoords && gmp.isMapReady()) {
                runCameraAction('Framing route...', () => gmp.frameRoute(currentRouteCoords));
            }
        } else if (e.key === 'o' || e.key === 'O') {
            if (currentRouteCoords && gmp.isMapReady()) {
                const state = getTourState();
                if (state.active) {
                    stopFollowCamera();
                } else {
                    runCameraAction('Orbiting current 3D view...', () => gmp.orbitCurrentView(getReducedMotionPreference() ? 2500 : 9000));
                }
            }
        } else if (e.key === '?') {
            e.preventDefault();
            toggleKeyboardModal();
        }
    });
}

// --- Theater Mode ---
function toggleTheaterMode(active) {
    theaterModeActive = active;
    const sidebar = document.querySelector('aside');
    if (active) {
        sidebar?.classList.add('hidden');
        theaterPill?.classList.remove('hidden');
    } else {
        sidebar?.classList.remove('hidden');
        theaterPill?.classList.add('hidden');
    }
    updateShareHudVisibility();
}

function setupTheaterMode() {
    theaterToggleBtn = document.getElementById('theater-toggle-btn');
    theaterPill = document.getElementById('theater-pill');
    theaterExpandBtn = document.getElementById('theater-expand-btn');
    theaterPlayBtn = document.getElementById('theater-play-btn');
    theaterStopBtn = document.getElementById('theater-stop-btn');
    theaterReadout = document.getElementById('theater-readout');
    theaterPlayIcon = document.getElementById('theater-play-icon');
    theaterPauseIcon = document.getElementById('theater-pause-icon');

    theaterToggleBtn?.addEventListener('click', () => toggleTheaterMode(true));
    theaterExpandBtn?.addEventListener('click', () => toggleTheaterMode(false));
    theaterPlayBtn?.addEventListener('click', () => {
        const state = getTourState();
        if (state.active) {
            pauseFollowCamera();
        } else {
            playFollowCamera(currentRouteCoords);
        }
    });
    theaterStopBtn?.addEventListener('click', () => {
        stopFollowCamera();
        toggleTheaterMode(false);
    });
}

// --- Live Telemetry Calculations ---
function getTelemetryAtDistance(distanceKm) {
    if (!currentActivityElevations || currentActivityElevations.length < 2) {
        return { elevationM: 0, grade: 0 };
    }

    let i = 0;
    while (i < currentActivityElevations.length - 1 && currentActivityElevations[i + 1].distanceKm < distanceKm) {
        i++;
    }

    const p1 = currentActivityElevations[i];
    const p2 = currentActivityElevations[i + 1];

    if (!p1 || !p2) {
        return { elevationM: p1?.elevationM || 0, grade: 0 };
    }

    const segmentDistKm = p2.distanceKm - p1.distanceKm;
    let elevationM = p1.elevationM;
    let grade = 0;

    if (segmentDistKm > 0) {
        const fraction = (distanceKm - p1.distanceKm) / segmentDistKm;
        elevationM = p1.elevationM + fraction * (p2.elevationM - p1.elevationM);

        const rise = p2.elevationM - p1.elevationM;
        const run = segmentDistKm * 1000;
        if (run > 0) {
            grade = (rise / run) * 100;
        }
    }

    return { elevationM, grade };
}

function updateLiveTelemetry(distanceKm) {
    const telemetryDiv = document.getElementById('live-telemetry');
    if (!telemetryDiv) return;

    const { elevationM, grade } = getTelemetryAtDistance(distanceKm);

    const distEl = document.getElementById('telemetry-distance');
    const elevEl = document.getElementById('telemetry-elevation');
    const gradeEl = document.getElementById('telemetry-grade');

    if (distEl) {
        distEl.textContent = useImperial
            ? `${(distanceKm * MILES_PER_KM).toFixed(2)} mi`
            : `${distanceKm.toFixed(2)} km`;
    }
    if (elevEl) {
        elevEl.textContent = useImperial
            ? `${(elevationM * FEET_PER_METER).toFixed(0)} ft`
            : `${elevationM.toFixed(0)} m`;
    }
    if (gradeEl) {
        gradeEl.textContent = `${grade.toFixed(1)}%`;
        const absGrade = Math.abs(grade);
        gradeEl.className = 'font-semibold';
        if (absGrade >= 8) {
            gradeEl.classList.add('text-red-400');
        } else if (absGrade >= 3) {
            gradeEl.classList.add('text-amber-300');
        } else {
            gradeEl.classList.add('text-emerald-300');
        }
    }
}

// --- Units Imperial/Metric System ---
function setupUnitsSystem() {
    unitToggleMetricBtn = document.getElementById('unit-toggle-metric');
    unitToggleImperialBtn = document.getElementById('unit-toggle-imperial');

    const urlState = readUrlState();
    if (urlState.units === 'metric') {
        useImperial = false;
    } else if (urlState.units === 'imperial') {
        useImperial = true;
    } else {
        useImperial = localStorage.getItem('units') !== 'metric';
    }

    const updateToggleUI = () => {
        if (useImperial) {
            unitToggleImperialBtn?.classList.add('bg-blue-600', 'text-white');
            unitToggleImperialBtn?.classList.remove('text-slate-300');
            unitToggleImperialBtn?.setAttribute('aria-pressed', 'true');
            unitToggleMetricBtn?.classList.remove('bg-blue-600', 'text-white');
            unitToggleMetricBtn?.classList.add('text-slate-300');
            unitToggleMetricBtn?.setAttribute('aria-pressed', 'false');
        } else {
            unitToggleMetricBtn?.classList.add('bg-blue-600', 'text-white');
            unitToggleMetricBtn?.classList.remove('text-slate-300');
            unitToggleMetricBtn?.setAttribute('aria-pressed', 'true');
            unitToggleImperialBtn?.classList.remove('bg-blue-600', 'text-white');
            unitToggleImperialBtn?.classList.add('text-slate-300');
            unitToggleImperialBtn?.setAttribute('aria-pressed', 'false');
        }
    };

    const handleUnitsChange = (newVal) => {
        if (useImperial === newVal) return;
        useImperial = newVal;
        localStorage.setItem('units', useImperial ? 'imperial' : 'metric');
        updateToggleUI();
        updateUrlState();

        if (currentActivityData) {
            updateStatsUI(currentActivityData);
        }
        if (!demoMode) {
            renderActivityDropdown();
        }
        if (currentActivityElevations && currentActivityElevations.length > 0) {
            drawElevationSVG(currentActivityElevations);
        }
        if (currentActivityData && tourDistanceTotal) {
            tourDistanceTotal.textContent = formatDistance(currentActivityData.distance, useImperial);
        }
        syncCameraControlsFromSettings();

        const state = getTourState();
        const totalDistanceKm = (currentActivityData?.distance || 0) / 1000;
        const currentDistKm = state.progress * totalDistanceKm;
        const totalDistFormatted = formatDistance(currentActivityData?.distance || 0, useImperial);
        const elapsedFormatted = useImperial
            ? `${(currentDistKm * MILES_PER_KM).toFixed(2)} mi`
            : `${currentDistKm.toFixed(2)} km`;
        if (tourDistanceElapsed) {
            tourDistanceElapsed.textContent = `${elapsedFormatted} / ${totalDistFormatted}`;
        }
        if (theaterReadout) {
            theaterReadout.textContent = `${elapsedFormatted} / ${totalDistFormatted}`;
        }
        if (state.active || state.progress > 0) {
            updateLiveTelemetry(currentDistKm);
        }
    };

    unitToggleMetricBtn?.addEventListener('click', () => handleUnitsChange(false));
    unitToggleImperialBtn?.addEventListener('click', () => handleUnitsChange(true));

    updateToggleUI();
}

// --- Responsive Mobile Bottom Sheet (Pointer Events + Peek Start) ---
function setupBottomSheet() {
    const dragHandle = document.getElementById('bottom-sheet-drag');
    const sidebar = document.querySelector('aside');
    if (!dragHandle || !sidebar) return;

    let startY = 0;
    let startHeight = 0;
    let isDragging = false;
    let dragMoved = false;
    let suppressClick = false;
    let activePointerId = null;

    const getHeights = () => {
        const vh = window.visualViewport?.height || window.innerHeight;
        return {
            peek: Math.round(Math.min(vh - 64, Math.max(240, vh * 0.30))),
            half: Math.round(Math.min(vh - 64, Math.max(360, vh * 0.56))),
            full: Math.round(vh - 12)
        };
    };

    const setHeight = (h) => {
        sidebar.style.height = `${h}px`;
    };

    const setSheetState = (nextState) => {
        currentSheetState = nextState;
        const heights = getHeights();
        setHeight(heights[nextState]);
        dragHandle.setAttribute('aria-expanded', nextState === 'peek' ? 'false' : 'true');
    };

    const enableTransition = (enable) => {
        if (enable) {
            sidebar.classList.add('transition-[height]', 'duration-300', 'ease-out');
        } else {
            sidebar.classList.remove('transition-[height]', 'duration-300', 'ease-out');
        }
    };

    dragHandle.addEventListener('pointerdown', (e) => {
        if (window.innerWidth >= 768) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startY = e.clientY;
        startHeight = sidebar.getBoundingClientRect().height;
        isDragging = true;
        dragMoved = false;
        activePointerId = e.pointerId;
        dragHandle.setPointerCapture?.(e.pointerId);
        enableTransition(false);
    });

    window.addEventListener('pointermove', (e) => {
        if (!isDragging || e.pointerId !== activePointerId) return;
        const deltaY = startY - e.clientY;
        if (Math.abs(deltaY) > 4) {
            dragMoved = true;
        }
        const heights = getHeights();
        const clampedHeight = Math.max(heights.peek, Math.min(heights.full, startHeight + deltaY));
        setHeight(clampedHeight);
    });

    const finishDrag = (e) => {
        if (!isDragging || e.pointerId !== activePointerId) return;
        isDragging = false;
        activePointerId = null;
        if (dragHandle.hasPointerCapture?.(e.pointerId)) {
            dragHandle.releasePointerCapture(e.pointerId);
        }
        enableTransition(true);

        if (!dragMoved) return;
        suppressClick = true;

        const currentHeight = sidebar.getBoundingClientRect().height;
        const heights = getHeights();
        const distPeek = Math.abs(currentHeight - heights.peek);
        const distHalf = Math.abs(currentHeight - heights.half);
        const distFull = Math.abs(currentHeight - heights.full);
        const minDist = Math.min(distPeek, distHalf, distFull);

        if (minDist === distPeek) {
            setSheetState('peek');
        } else if (minDist === distHalf) {
            setSheetState('half');
        } else {
            setSheetState('full');
        }
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    dragHandle.addEventListener('click', () => {
        if (window.innerWidth >= 768) return;
        if (suppressClick) {
            suppressClick = false;
            return;
        }
        enableTransition(true);
        if (currentSheetState === 'peek') {
            setSheetState('half');
        } else if (currentSheetState === 'half') {
            setSheetState('full');
        } else {
            setSheetState('peek');
        }
    });

    const handleResize = () => {
        if (window.innerWidth >= 768) {
            sidebar.style.height = '';
        } else {
            setSheetState(currentSheetState);
        }
    };

    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    handleResize();
}

// --- Activity Dropdown (Connected Strava Mode) ---
function stripActivityEmoji(name) {
    return String(name || 'Unnamed Activity')
        .replace(/[🚴🚵🏃🥾🚶🏊🛶📍🌲⚡]|⛷️?/gu, '')
        .trim();
}

function renderActivityDropdown() {
    if (!selectList) return;

    const prevSelectedId = selectList.value;
    selectList.innerHTML = '';

    const getActivityDate = (activity) => {
        if (activity.start_date) return new Date(activity.start_date);
        const activityId = strava.getActivityId(activity);
        if (activityId === 'demo-alpine-ride') return new Date('2026-07-03T10:00:00Z');
        if (activityId === 'demo-coastal-run') return new Date('2026-07-02T08:00:00Z');
        return new Date();
    };

    let gpsActivities = allActivities.filter((activity) => activity.map && activity.map.summary_polyline);

    if (selectedSportFilter !== 'all') {
        gpsActivities = gpsActivities.filter((activity) => {
            const type = normalizeSportType(activity);
            if (selectedSportFilter === 'ride') return type.includes('ride');
            if (selectedSportFilter === 'run') return type.includes('run');
            if (selectedSportFilter === 'hike') return type === 'hike' || type === 'walk';
            return true;
        });
    }

    const query = (activitySearchInput?.value || '').toLowerCase().trim();
    if (query !== '') {
        gpsActivities = gpsActivities.filter((activity) =>
            (activity.name || '').toLowerCase().includes(query)
        );
    }

    if (gpsActivities.length === 0) {
        const option = document.createElement('option');
        option.textContent = 'No matching activities found';
        option.disabled = true;
        option.selected = true;
        selectList.appendChild(option);
        return;
    }

    gpsActivities.sort((a, b) => getActivityDate(b) - getActivityDate(a));

    const groups = {};
    gpsActivities.forEach((activity) => {
        const date = getActivityDate(activity);
        const groupKey = date.toLocaleString('default', { month: 'long', year: 'numeric' });
        if (!groups[groupKey]) groups[groupKey] = [];
        groups[groupKey].push(activity);
    });

    const defaultOption = document.createElement('option');
    defaultOption.textContent = 'Select an Activity...';
    defaultOption.disabled = true;
    if (!prevSelectedId || prevSelectedId === 'Select an Activity...') {
        defaultOption.selected = true;
    }
    selectList.appendChild(defaultOption);

    Object.keys(groups).forEach((groupName) => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = groupName;

        groups[groupName].forEach((activity) => {
            const activityId = strava.getActivityId(activity);
            if (!activityId) return;
            const option = document.createElement('option');
            option.value = activityId;

            const date = getActivityDate(activity);
            const dateStr = date.toLocaleString('default', { month: 'short', day: '2-digit' });
            const distStr = formatDistance(activity.distance, useImperial);
            const elevStr = formatElevation(activity.total_elevation_gain, useImperial);
            const cleanName = stripActivityEmoji(activity.name);

            option.textContent = `${cleanName} · ${dateStr} · ${distStr} (${elevStr})`;
            if (activityId === prevSelectedId) {
                option.selected = true;
            }
            optgroup.appendChild(option);
        });

        selectList.appendChild(optgroup);
    });
}

function setupActivityPickerFilters() {
    activitySearchInput = document.getElementById('activity-search');
    sportChipsContainer = document.getElementById('sport-chips');

    activitySearchInput?.addEventListener('input', () => {
        renderActivityDropdown();
    });

    if (sportChipsContainer) {
        const chips = sportChipsContainer.querySelectorAll('.sport-chip');
        chips.forEach((chip) => {
            chip.addEventListener('click', () => {
                chips.forEach((c) => {
                    c.classList.remove('is-active');
                    c.setAttribute('aria-pressed', 'false');
                });
                chip.classList.add('is-active');
                chip.setAttribute('aria-pressed', 'true');

                selectedSportFilter = chip.dataset.sport;
                renderActivityDropdown();
            });
        });
    }
}

// --- Demo Mode Setup ---
function setDemoPillActive(routeId) {
    const pills = document.querySelectorAll('.demo-route-pill');
    pills.forEach((pill) => {
        const active = pill.dataset.demoId === routeId;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}

async function selectDemoRoute(routeId) {
    setDemoPillActive(routeId);
    clearActivityDisplay();
    await fetchAndDisplayDetailedActivity(routeId);
}

function enterDemoMode(preferredActivityId) {
    demoMode = true;
    gmp.stopDefaultOrbit();
    if (activityFilterDiv) activityFilterDiv.classList.add('hidden');
    if (demoRouteBar) demoRouteBar.classList.remove('hidden');
    if (footerProfileImg) {
        footerProfileImg.removeAttribute('src');
        footerProfileImg.classList.add('hidden');
    }
    if (athleteBar) athleteBar.classList.add('hidden');
    if (footerAthleteInfo) footerAthleteInfo.classList.add('hidden');
    if (logoutButton) logoutButton.classList.add('hidden');
    updateFooterVisibility();

    const targetDemoId = resolveInitialDemoRouteId(preferredActivityId, demoActivities);
    return selectDemoRoute(targetDemoId);
}

function setupDemoControls() {
    const pills = document.querySelectorAll('.demo-route-pill');
    pills.forEach((pill) => {
        pill.addEventListener('click', () => {
            const routeId = pill.dataset.demoId;
            if (routeId && routeId !== currentActivityId) {
                selectDemoRoute(routeId);
            }
        });
    });

    if (stravaConnectButton) {
        stravaConnectButton.addEventListener('click', () => {
            const authUrl = strava.getStravaAuthUrl();
            if (authUrl) {
                showLoading(true, 'Redirecting to Strava...');
                window.location.href = authUrl;
            }
        });
    }
}

// --- Initialization ---
async function initApp() {
    debug('Initializing App...');
    setupShareButton();
    const urlState = readUrlState();
    initialUrlCameraOverrides = {
        height: urlState.cameraHeight,
        range: urlState.cameraRange,
        tilt: urlState.cameraTilt,
        smoothness: urlState.cameraSmoothness
    };

    mapHost = document.getElementById('map3d-host');
    stravaConnectButton = document.getElementById('strava-connect-button');
    demoRouteBar = document.getElementById('demo-route-bar');
    loadingIndicator = document.getElementById('loading-indicator');
    loadingText = document.getElementById('loading-text');
    errorMessageDiv = document.getElementById('error-message');
    statsContainer = document.getElementById('activity-stats');
    activityNameEl = document.getElementById('activity-name');
    activityDistEl = document.getElementById('activity-distance');
    activityTimeEl = document.getElementById('activity-time');
    activityElevEl = document.getElementById('activity-elevation');
    activityFilterDiv = document.getElementById('activity-filter');
    startDateInput = document.getElementById('start-date');
    endDateInput = document.getElementById('end-date');
    activityCountInput = document.getElementById('activity-count');
    fetchFilteredButton = document.getElementById('fetch-filtered-activities');
    sidebarFooter = document.getElementById('sidebar-footer');
    athleteBar = document.getElementById('athlete-bar');
    footerAthleteInfo = document.getElementById('footer-athlete-info');
    footerProfileImg = document.getElementById('footer-strava_profile');
    footerProfileName = document.getElementById('footer-strava-username');
    logoutButton = document.getElementById('logout-button');
    cameraStatusEl = document.getElementById('camera-status');
    fitRouteButton = document.getElementById('fit-route-button');
    orbitRouteButton = document.getElementById('orbit-route-button');

    tourScrubber = document.getElementById('tour-scrubber');
    tourPlayBtn = document.getElementById('tour-play-btn');
    tourStopBtn = document.getElementById('tour-stop-btn');
    playIcon = document.getElementById('play-icon');
    pauseIcon = document.getElementById('pause-icon');
    tourDistanceElapsed = document.getElementById('tour-distance-elapsed');
    tourDistanceTotal = document.getElementById('tour-distance-total');

    followCameraSpeedSlider = document.getElementById('follow-camera-speed-slider');
    followCameraSpeedValue = document.getElementById('follow-camera-speed-value');
    tourHeightSlider = document.getElementById('tour-height-slider');
    tourHeightValue = document.getElementById('tour-height-value');
    tourRangeSlider = document.getElementById('tour-range-slider');
    tourRangeValue = document.getElementById('tour-range-value');
    tourTiltSlider = document.getElementById('tour-tilt-slider');
    tourTiltValue = document.getElementById('tour-tilt-value');
    tourSmoothnessSlider = document.getElementById('tour-smoothness-slider');
    tourSmoothnessValue = document.getElementById('tour-smoothness-value');

    elevationProfileContainer = document.getElementById('elevation-profile-container');
    elevationPlaceholder = document.getElementById('elevation-placeholder');
    elevationSvg = document.getElementById('elevation-svg');
    elevationHoverLine = document.getElementById('elevation-hover-line');
    elevationProgressLine = document.getElementById('elevation-progress-line');
    elevationHoverDot = document.getElementById('elevation-hover-dot');
    elevationTooltip = document.getElementById('elevation-tooltip');

    if (!mapHost || !activityFilterDiv || !fetchFilteredButton || !footerAthleteInfo || !logoutButton || !stravaConnectButton || !fitRouteButton || !orbitRouteButton || !tourPlayBtn || !tourScrubber || !elevationProfileContainer) {
        showError('Essential HTML elements are missing. Cannot initialize.');
        return;
    }

    const helpers = { showLoading, showError };
    strava.setHelpers(helpers);
    gmp.setHelpers(helpers);

    setupUnitsSystem();
    setupActivityPickerFilters();
    setupKeyboardShortcuts();
    setupTheaterMode();
    setupBottomSheet();
    setupDemoControls();
    setInitialDateInputs(urlState);
    initTourPlayer(urlState);
    initElevationHover();

    fitRouteButton.addEventListener('click', () => runCameraAction('Framing route...', () => gmp.frameRoute(currentRouteCoords)));
    orbitRouteButton.addEventListener('click', () => runCameraAction('Orbiting current 3D view...', () => gmp.orbitCurrentView(getReducedMotionPreference() ? 2500 : 9000)));

    let mapInitError = null;
    try {
        await gmp.initMap(mapHost, import.meta.env.VITE_GMP_API_KEY);
    } catch (err) {
        if (import.meta.env.VITE_GMP_API_KEY) error('Initialization failed:', err);
        showLoading(false);
        mapInitError = /API Key/i.test(err?.message || '')
            ? "3D map couldn't load: Google Maps API key is missing or invalid. Stats and elevation remain available."
            : `3D map couldn't load: ${err?.message || 'unknown error'}. Stats and elevation remain available.`;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const tempToken = urlParams.get('code');
    const urlStateParam = urlParams.get('state');
    const activeUrlState = readUrlState();

    if (activeUrlState.activityId && activeUrlState.activityId.startsWith('demo-')) {
        await enterDemoMode(activeUrlState.activityId);
    } else if (tempToken) {
        gmp.stopDefaultOrbit();
        const storedState = sessionStorage.getItem('oauth_state');
        sessionStorage.removeItem('oauth_state');

        const params = new URLSearchParams(window.location.search);
        params.delete('code');
        params.delete('scope');
        params.delete('state');
        const queryString = params.toString();
        const cleanUrl = window.location.pathname + (queryString ? `?${queryString}` : '');
        window.history.replaceState({}, document.title, cleanUrl);

        if (!urlStateParam || urlStateParam !== storedState) {
            showError('Security error: OAuth state mismatch (potential CSRF request).');
            await enterDemoMode();
            return;
        }

        try {
            const authData = await strava.exchangeToken(tempToken);
            handleSuccessfulAuth(authData);
        } catch {
            await enterDemoMode();
        }
    } else {
        const cachedAuthData = strava.getCachedAuthData();
        if (cachedAuthData?.access_token) {
            gmp.stopDefaultOrbit();
            await strava.ensureValidToken();
            const refreshed = strava.getCachedAuthData();
            if (refreshed?.access_token) {
                handleSuccessfulAuth(refreshed);
            } else {
                await enterDemoMode();
            }
        } else {
            await enterDemoMode();
        }
    }

    if (mapInitError) {
        showError(mapInitError);
    }
}

function setCameraControlsEnabled(isEnabled) {
    [fitRouteButton, orbitRouteButton, tourPlayBtn, tourStopBtn, tourScrubber, theaterToggleBtn].forEach((el) => {
        if (!el) return;
        el.disabled = !isEnabled;
        el.classList.toggle('opacity-50', !isEnabled);
        el.classList.toggle('cursor-not-allowed', !isEnabled);
    });

    if (!isEnabled && tourStopBtn) {
        tourStopBtn.disabled = true;
    }
}

function handleSuccessfulAuth(authData) {
    if (!authData || !authData.access_token) {
        showError('Strava authentication succeeded but no access token was received.');
        error('Invalid authData received:', authData);
        return;
    }

    demoMode = false;
    gmp.stopDefaultOrbit();
    if (demoRouteBar) demoRouteBar.classList.add('hidden');

    const safeAvatarUrl = athleteAvatarUrl(authData.athlete?.profile_medium);
    if (footerProfileImg) {
        if (safeAvatarUrl) {
            footerProfileImg.src = safeAvatarUrl;
            footerProfileImg.classList.remove('hidden');
        } else {
            footerProfileImg.removeAttribute('src');
            footerProfileImg.classList.add('hidden');
        }
    }
    if (footerProfileName) {
        footerProfileName.textContent = `${authData.athlete?.firstname || ''} ${authData.athlete?.lastname || ''}`.trim() || 'Strava Athlete';
    }
    if (athleteBar) athleteBar.classList.remove('hidden');
    if (footerAthleteInfo) footerAthleteInfo.classList.remove('hidden');
    if (activityFilterDiv) activityFilterDiv.classList.remove('hidden');

    if (fetchFilteredButton) {
        fetchFilteredButton.onclick = () => {
            updateUrlState();
            handleFetchFilteredActivities();
        };
    }

    if (logoutButton) {
        logoutButton.classList.remove('hidden');
        logoutButton.onclick = handleLogout;
    }
    updateFooterVisibility();

    handleFetchFilteredActivities();
}

function updateCameraStatus(message) {
    if (cameraStatusEl) cameraStatusEl.textContent = message;
}

function getReducedMotionPreference() {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

async function runCameraAction(status, action) {
    if (!currentRouteCoords || !gmp.isMapReady()) {
        showError('3D map is unavailable or no route is loaded.');
        return;
    }
    updateCameraStatus(status);
    stopFollowCamera();
    await action();
    updateCameraStatus('Camera synced to the selected route.');
}

async function handleLogout() {
    debug('Disconnecting Strava...');
    gmp.stopDefaultOrbit();
    if (demoMode) {
        demoMode = false;
        window.location.href = window.location.pathname;
        return;
    }
    try {
        await strava.deauthorizeStrava();
    } catch (err) {
        warn('Strava deauthorization failed; clearing local session.', err);
        strava.clearStravaToken();
    }
    if (footerProfileImg) {
        footerProfileImg.removeAttribute('src');
        footerProfileImg.classList.add('hidden');
    }
    if (athleteBar) athleteBar.classList.add('hidden');
    if (footerAthleteInfo) footerAthleteInfo.classList.add('hidden');
    if (logoutButton) logoutButton.classList.add('hidden');
    updateFooterVisibility();
    window.location.href = window.location.pathname;
}

// --- Activity Fetching and Filtering ---
async function handleFetchFilteredActivities() {
    if (demoMode) {
        await enterDemoMode(currentActivityId);
        return;
    }
    const token = await strava.ensureValidToken();
    if (!token) {
        showError('Not authenticated with Strava.');
        return;
    }
    if (!startDateInput || !endDateInput || !activityCountInput) {
        showError('Filter input elements not found.');
        return;
    }

    const startDate = startDateInput.value;
    const endDate = endDateInput.value;
    const count = parseInt(activityCountInput.value, 10) || 30;

    let beforeTimestamp = null;
    if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        beforeTimestamp = Math.floor(endOfDay.getTime() / 1000);
    }

    let afterTimestamp = null;
    if (startDate) {
        const startOfDay = new Date(startDate);
        startOfDay.setHours(0, 0, 0, 0);
        afterTimestamp = Math.floor(startOfDay.getTime() / 1000);
    }

    try {
        const activities = await strava.fetchActivities(token, beforeTimestamp, afterTimestamp, count);
        handleActivitiesResponse(activities);
    } catch (err) {
        error('Failed to fetch or handle activities:', err);
    }
}

// --- Activity List Handling ---
function handleActivitiesResponse(activities) {
    const actSelectContainer = document.getElementById('act_select');
    selectList = document.getElementById('select_lst');
    if (!selectList || !actSelectContainer) {
        showError('Activity selection UI elements not found.');
        return;
    }

    allActivities = activities || [];
    const gpsActivities = allActivities.filter((activity) => activity.map && activity.map.summary_polyline);

    if (gpsActivities.length === 0) {
        debug('No GPS-recorded activities found for the selected filters.');
        showError('No GPS-recorded activities found. Manual and indoor activities cannot be explored in 3D.');
        selectList.innerHTML = '<option disabled selected>No GPS activities found</option>';
        actSelectContainer.classList.remove('hidden');
        clearActivityDisplay();
        return;
    }

    actSelectContainer.classList.remove('hidden');
    renderActivityDropdown();
    selectList.onchange = handleActivitySelectionChange;

    const urlState = readUrlState();
    let foundUrlActivity = false;

    if (urlState.activityId) {
        for (let i = 0; i < selectList.options.length; i++) {
            if (selectList.options[i].value === urlState.activityId) {
                selectList.selectedIndex = i;
                handleActivitySelectionChange({ target: selectList });
                foundUrlActivity = true;
                break;
            }
        }
    }

    if (!foundUrlActivity) {
        if (urlState.activityId) {
            clearActivityDisplay();
            fetchAndDisplayDetailedActivity(urlState.activityId);
        } else if (selectList.options.length > 1) {
            let firstValuedIndex = -1;
            for (let i = 0; i < selectList.options.length; i++) {
                if (selectList.options[i].value && selectList.options[i].value !== 'Select an Activity...') {
                    firstValuedIndex = i;
                    break;
                }
            }
            if (firstValuedIndex !== -1 && selectList.options[firstValuedIndex]) {
                selectList.selectedIndex = firstValuedIndex;
                handleActivitySelectionChange({ target: selectList });
            } else {
                clearActivityDisplay();
            }
        } else {
            clearActivityDisplay();
        }
    }
}

function handleActivitySelectionChange(event) {
    const selectedOption = event.target.options[event.target.selectedIndex];
    const activityId = selectedOption?.value;

    if (activityId && activityId !== 'Select an Activity...') {
        clearActivityDisplay();
        fetchAndDisplayDetailedActivity(activityId);
    }
}

// --- Detailed Activity Display ---
function clearActivityDisplay() {
    debug('Clearing previous activity display...');
    stopFollowCamera();
    clearTourRoute();
    gmp.removePreviousPolyline();
    gmp.clearPhotoMarkers();
    gmp.updateTrackingMarker(null);
    currentRouteCoords = null;
    setCameraControlsEnabled(false);

    if (statsContainer) statsContainer.classList.add('hidden');
    if (activityNameEl) activityNameEl.textContent = '';
    if (activityDistEl) activityDistEl.textContent = '';
    if (activityTimeEl) activityTimeEl.textContent = '';
    if (activityElevEl) activityElevEl.textContent = '';

    currentActivityElevations = [];
    showElevationPlaceholder('No activity loaded');
    const unitLabel = useImperial ? 'mi' : 'km';
    if (tourDistanceElapsed) tourDistanceElapsed.textContent = `0.00 / 0.00 ${unitLabel}`;
    if (tourDistanceTotal) tourDistanceTotal.textContent = 'route total';
    if (tourScrubber) {
        tourScrubber.value = 0;
        tourScrubber.disabled = true;
    }

    currentActivityId = null;
    currentActivityData = null;
    updateShareHudVisibility();
    updateUrlState();
    toggleTheaterMode(false);
}

async function fetchAndDisplayDetailedActivity(rawActivityId) {
    const activityId = strava.getActivityId(rawActivityId);
    if (demoMode || (typeof activityId === 'string' && activityId.startsWith('demo-'))) {
        gmp.stopDefaultOrbit();
        demoMode = true;
        const demoActivity = demoActivities.find((a) => strava.getActivityId(a) === activityId);
        if (demoActivity) {
            setDemoPillActive(activityId);
            currentActivityId = activityId;
            updateUrlState();
            await displayDetailedActivity(demoActivity, demoActivity.streams);
            return;
        }
    }

    const token = await strava.ensureValidToken();
    if (!token) {
        showError('Cannot fetch details, not authenticated.');
        return;
    }
    if (!activityId) {
        showError('Cannot fetch details, no Activity ID provided.');
        return;
    }
    currentActivityId = activityId;

    try {
        updateUrlState();
        const detailedActivityData = await strava.fetchDetailedActivityData(activityId, token);
        let altitudeStream = null;
        let distanceStream = null;
        let latlngStream = null;
        try {
            const streams = await strava.fetchActivityStreams(activityId, token, ['altitude', 'distance', 'latlng']);
            if (streams) {
                altitudeStream = streams.altitude;
                distanceStream = streams.distance;
                latlngStream = streams.latlng;
            }
        } catch (streamError) {
            error(`Failed to fetch streams for activity ${activityId}:`, streamError);
        }
        await displayDetailedActivity(detailedActivityData, { altitudeStream, distanceStream, latlngStream });
    } catch (err) {
        error(`Failed to fetch or display detailed activity ${activityId}:`, err);
    }
}

async function displayDetailedActivity(activityData, streams) {
    const { altitudeStream, latlngStream } = streams || {};
    const resolvedActivityId = strava.getActivityId(activityData);
    debug(`[displayDetailedActivity] Called for activity ID: ${resolvedActivityId}`);

    if (!activityData?.map?.polyline) {
        showError('Detailed activity data is missing map polyline.');
        error('Missing polyline:', activityData);
        return;
    }

    if (!resolvedActivityId || resolvedActivityId !== currentActivityId) {
        warn(`[displayDetailedActivity] Stale data received for ${resolvedActivityId}, expected ${currentActivityId}. Ignoring.`);
        return;
    }

    gmp.stopDefaultOrbit();
    showLoading(true, 'Processing activity route...');

    try {
        currentActivityData = activityData;
        gmp.setRiderActivityType(activityData);

        const decodedPathLatLng = gmp.decodePolyline(activityData.map.polyline);
        if (decodedPathLatLng.length === 0) {
            showError('Failed to decode or process activity route.');
            return;
        }

        if (altitudeStream?.data && latlngStream?.data) {
            const altData = altitudeStream.data;
            const llData = latlngStream.data;
            const streamLen = Math.min(altData.length, llData.length);

            if (streamLen > 0) {
                let streamIdx = 0;
                for (let i = 0; i < decodedPathLatLng.length; i++) {
                    const pt = decodedPathLatLng[i];
                    const literal = toLatLngLiteral(pt);
                    const lat = literal.lat;
                    const lng = literal.lng;

                    let bestIdx = streamIdx;
                    let minDiff = Math.abs(llData[streamIdx][0] - lat) + Math.abs(llData[streamIdx][1] - lng);

                    const lookAhead = Math.min(streamLen, streamIdx + 50);
                    for (let j = streamIdx + 1; j < lookAhead; j++) {
                        const diff = Math.abs(llData[j][0] - lat) + Math.abs(llData[j][1] - lng);
                        if (diff < minDiff) {
                            minDiff = diff;
                            bestIdx = j;
                        }
                    }
                    streamIdx = bestIdx;
                    pt.altitude = altData[streamIdx];
                }
            }
        }

        currentRouteCoords = decodedPathLatLng;

        updateStatsUI(activityData);

        const totalDistFormatted = formatDistance(activityData.distance, useImperial);
        const zeroDist = useImperial ? '0.00 mi' : '0.00 km';
        if (tourDistanceTotal) tourDistanceTotal.textContent = totalDistFormatted;
        if (tourDistanceElapsed) tourDistanceElapsed.textContent = `${zeroDist} / ${totalDistFormatted}`;
        if (theaterReadout) theaterReadout.textContent = `${zeroDist} / ${totalDistFormatted}`;

        await configureElevationWidget(decodedPathLatLng, streams);
        await loadTourRoute(decodedPathLatLng);

        if (initialUrlCameraOverrides) {
            const override = {};
            if (typeof initialUrlCameraOverrides.height === 'number') override.height = initialUrlCameraOverrides.height;
            if (typeof initialUrlCameraOverrides.range === 'number') override.range = initialUrlCameraOverrides.range;
            if (typeof initialUrlCameraOverrides.tilt === 'number') override.tilt = initialUrlCameraOverrides.tilt;
            if (typeof initialUrlCameraOverrides.smoothness === 'number') override.smoothness = initialUrlCameraOverrides.smoothness;
            if (Object.keys(override).length > 0) {
                setTourSettings(override);
            }
            initialUrlCameraOverrides = null;
        }
        syncCameraControlsFromSettings();
        updateShareHudVisibility();

        if (gmp.isMapReady()) {
            try {
                gmp.displayPolyline(decodedPathLatLng);
                await gmp.frameRoute(decodedPathLatLng, {
                    rangeMultiplier: 1.45,
                    tilt: 62,
                    duration: getReducedMotionPreference() ? 0 : 1400
                });
                if (gmp.isMapReady()) {
                    setCameraControlsEnabled(true);
                    updateCameraStatus('Route loaded.');
                } else {
                    setCameraControlsEnabled(false);
                }
            } catch (mapErr) {
                warn('3D map route rendering failed; stats and elevation remain available:', mapErr);
                setCameraControlsEnabled(false);
            }
        } else {
            setCameraControlsEnabled(false);
        }

        if (gmp.isMapReady()) {
            try {
                if (demoMode || activityData.demo) {
                    await gmp.displayPhotoMarkers(activityData.photos || []);
                } else {
                    const token = await strava.ensureValidToken();
                    if (token) {
                        const photosData = await strava.fetchPhotoData(resolvedActivityId, token);
                        if (resolvedActivityId === currentActivityId) {
                            await gmp.displayPhotoMarkers(photosData);
                        }
                    }
                }
            } catch (photoError) {
                error('Failed to fetch or display photos:', photoError);
            }
        }
    } finally {
        showLoading(false);
    }
}

function updateStatsUI(activityData) {
    const distanceStr = formatDistance(activityData.distance, useImperial);
    const movingTimeFormatted = formatDuration(activityData.moving_time);
    const elevationGainStr = formatElevation(activityData.total_elevation_gain, useImperial);

    if (activityNameEl) activityNameEl.textContent = stripActivityEmoji(activityData.name);
    if (activityDistEl) activityDistEl.textContent = distanceStr;
    if (activityTimeEl) activityTimeEl.textContent = movingTimeFormatted;
    if (activityElevEl) activityElevEl.textContent = elevationGainStr;
    if (statsContainer) statsContainer.classList.remove('hidden');
}

async function configureElevationWidget(decodedPathLatLng, streams) {
    if (!elevationProfileContainer) return;

    showElevationPlaceholder('Loading elevation profile...');

    const chartPoints = [];
    const { altitudeStream, distanceStream, latlngStream } = streams || {};

    if (altitudeStream?.data && distanceStream?.data && latlngStream?.data) {
        const altData = altitudeStream.data;
        const distData = distanceStream.data;
        const llData = latlngStream.data;
        const length = Math.min(altData.length, distData.length, llData.length);

        const targetCount = 300;
        const step = Math.max(1, Math.ceil(length / targetCount));

        for (let i = 0; i < length; i += step) {
            chartPoints.push({
                distanceKm: distData[i] / 1000,
                elevationM: altData[i],
                lat: llData[i][0],
                lng: llData[i][1]
            });
        }
        if (length > 0 && (length - 1) % step !== 0) {
            chartPoints.push({
                distanceKm: distData[length - 1] / 1000,
                elevationM: altData[length - 1],
                lat: llData[length - 1][0],
                lng: llData[length - 1][1]
            });
        }
    } else {
        const maxPoints = 200;
        const downsampledPath = gmp.downsamplePath(decodedPathLatLng, maxPoints);

        if (downsampledPath && downsampledPath.length > 0) {
            try {
                const elevations = await gmp.getElevationsForPoints(downsampledPath);
                let accumDistKm = 0;
                const firstPt = toLatLngLiteral(downsampledPath[0]);
                chartPoints.push({
                    distanceKm: 0,
                    elevationM: elevations[0],
                    lat: firstPt.lat,
                    lng: firstPt.lng
                });

                for (let i = 1; i < downsampledPath.length; i++) {
                    const ptPrev = toLatLngLiteral(downsampledPath[i - 1]);
                    const ptCurr = toLatLngLiteral(downsampledPath[i]);
                    accumDistKm += haversineKm(ptPrev, ptCurr);
                    chartPoints.push({
                        distanceKm: accumDistKm,
                        elevationM: elevations[i],
                        lat: ptCurr.lat,
                        lng: ptCurr.lng
                    });
                }
            } catch (err) {
                error('Fallback elevation query failed:', err);
            }
        }
    }

    if (chartPoints.length < 2) {
        showElevationPlaceholder('Could not load elevation profile');
        return;
    }

    currentActivityElevations = chartPoints;
    drawElevationSVG(chartPoints);
}

// --- Dynamic Elevation SVG segment coloring by grade ---
function drawElevationSVG(points) {
    if (!elevationSvg) return;

    const elevationsUnit = points.map((p) => (useImperial ? p.elevationM * FEET_PER_METER : p.elevationM));
    const distancesUnit = points.map((p) => (useImperial ? p.distanceKm * MILES_PER_KM : p.distanceKm));

    const minElev = Math.min(...elevationsUnit);
    const maxElev = Math.max(...elevationsUnit);
    const totalDist = distancesUnit[distancesUnit.length - 1];

    const elevRange = maxElev - minElev;
    const elevPadding = elevRange * 0.1 || 10;
    const yMin = Math.max(0, minElev - elevPadding);
    const yMax = maxElev + elevPadding;

    const svgWidth = 1000;
    const svgHeight = 100;

    let segmentsHtml = '';
    let linePathData = '';
    let areaPathData = '';

    points.forEach((p, idx) => {
        const xPercent = totalDist > 0 ? (useImperial ? p.distanceKm * MILES_PER_KM : p.distanceKm) / totalDist : 0;
        const yPercent = ((useImperial ? p.elevationM * FEET_PER_METER : p.elevationM) - yMin) / (yMax - yMin);

        const x = xPercent * svgWidth;
        const y = svgHeight - yPercent * svgHeight;

        if (idx === 0) {
            linePathData = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
            areaPathData = `M ${x.toFixed(1)} ${svgHeight} L ${x.toFixed(1)} ${y.toFixed(1)}`;
        } else {
            linePathData += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
            areaPathData += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }

        if (idx < points.length - 1) {
            const p2 = points[idx + 1];
            const x2Percent = totalDist > 0 ? (useImperial ? p2.distanceKm * MILES_PER_KM : p2.distanceKm) / totalDist : 0;
            const y2Percent = ((useImperial ? p2.elevationM * FEET_PER_METER : p2.elevationM) - yMin) / (yMax - yMin);
            const x2 = x2Percent * svgWidth;
            const y2 = svgHeight - y2Percent * svgHeight;

            const rise = p2.elevationM - p.elevationM;
            const run = (p2.distanceKm - p.distanceKm) * 1000;
            const grade = run > 0 ? (rise / run) * 100 : 0;
            const absGrade = Math.abs(grade);

            let color = '#22c55e';
            let fillOpacity = '0.35';
            if (absGrade >= 8) {
                color = '#ef4444';
                fillOpacity = '0.45';
            } else if (absGrade >= 3) {
                color = '#f59e0b';
                fillOpacity = '0.4';
            }

            segmentsHtml += `
                <polygon points="${x.toFixed(1)},${svgHeight} ${x.toFixed(1)},${y.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${svgHeight}" fill="${color}" fill-opacity="${fillOpacity}"></polygon>
                <line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="2" stroke-linecap="round"></line>
            `;
        }
    });

    areaPathData += ` L ${svgWidth} ${svgHeight} Z`;

    const areaPath = elevationSvg.querySelector('#elevation-area');
    const linePath = elevationSvg.querySelector('#elevation-line');
    if (areaPath) areaPath.setAttribute('d', areaPathData);
    if (linePath) linePath.setAttribute('d', linePathData);

    const segmentsGroup = elevationSvg.querySelector('#elevation-segments');
    if (segmentsGroup) {
        segmentsGroup.innerHTML = segmentsHtml;
    } else {
        const newGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        newGroup.id = 'elevation-segments';
        newGroup.innerHTML = segmentsHtml;
        elevationSvg.appendChild(newGroup);
    }

    elevationSvg.setAttribute('viewBox', `0 0 ${svgWidth} ${svgHeight}`);
    elevationSvg.classList.remove('hidden');
    if (elevationPlaceholder) elevationPlaceholder.classList.add('hidden');
}

function showElevationPlaceholder(text) {
    if (elevationPlaceholder) {
        elevationPlaceholder.textContent = text;
        elevationPlaceholder.classList.remove('hidden');
    }
    if (elevationSvg) elevationSvg.classList.add('hidden');
    hideElevationHover();
    if (elevationProgressLine) elevationProgressLine.style.opacity = '0';
}

function hideElevationHover() {
    if (elevationHoverLine) elevationHoverLine.style.opacity = '0';
    if (elevationHoverDot) elevationHoverDot.style.opacity = '0';
    if (elevationTooltip) elevationTooltip.style.opacity = '0';
    gmp.updateTrackingMarker(null);
}

function initElevationHover() {
    if (!elevationProfileContainer) return;

    let isScrubbing = false;
    let activePointerId = null;

    const updateFromClientX = (clientX, shouldSeek) => {
        if (!currentActivityElevations || currentActivityElevations.length < 2) return;

        const rect = elevationProfileContainer.getBoundingClientRect();
        if (rect.width <= 0) return;
        const mouseX = clientX - rect.left;
        const percent = Math.max(0, Math.min(1, mouseX / rect.width));

        const totalDistKm = currentActivityElevations[currentActivityElevations.length - 1].distanceKm;
        const targetDistKm = percent * totalDistKm;

        let closestIdx = 0;
        let minDiff = Infinity;
        for (let i = 0; i < currentActivityElevations.length; i++) {
            const diff = Math.abs(currentActivityElevations[i].distanceKm - targetDistKm);
            if (diff < minDiff) {
                minDiff = diff;
                closestIdx = i;
            }
        }

        const point = currentActivityElevations[closestIdx];
        const pointDist = useImperial ? point.distanceKm * MILES_PER_KM : point.distanceKm;
        const pointElev = useImperial ? point.elevationM * FEET_PER_METER : point.elevationM;
        const distLabel = useImperial ? 'mi' : 'km';
        const elevLabel = useImperial ? 'ft' : 'm';

        const xPos = percent * rect.width;
        if (elevationHoverLine) {
            elevationHoverLine.style.left = `${xPos}px`;
            elevationHoverLine.style.opacity = '1';
        }

        const elevationsUnit = currentActivityElevations.map((p) => (useImperial ? p.elevationM * FEET_PER_METER : p.elevationM));
        const minElev = Math.min(...elevationsUnit);
        const maxElev = Math.max(...elevationsUnit);
        const elevRange = maxElev - minElev;
        const elevPadding = elevRange * 0.1 || 10;
        const yMin = Math.max(0, minElev - elevPadding);
        const yMax = maxElev + elevPadding;

        const yPercent = (pointElev - yMin) / (yMax - yMin);
        const yPos = rect.height - yPercent * rect.height;

        if (elevationHoverDot) {
            elevationHoverDot.style.left = `${xPos}px`;
            elevationHoverDot.style.top = `${yPos}px`;
            elevationHoverDot.style.opacity = '1';
        }

        if (elevationTooltip) {
            elevationTooltip.textContent = `${pointDist.toFixed(2)} ${distLabel} · ${pointElev.toFixed(0)} ${elevLabel}`;
            elevationTooltip.style.opacity = '1';

            const tooltipRect = elevationTooltip.getBoundingClientRect();
            let tooltipX = xPos + 10;
            if (tooltipX + tooltipRect.width > rect.width) {
                tooltipX = xPos - tooltipRect.width - 10;
            }
            let tooltipY = yPos - tooltipRect.height - 10;
            if (tooltipY < 0) {
                tooltipY = yPos + 10;
            }
            elevationTooltip.style.left = `${Math.max(4, tooltipX)}px`;
            elevationTooltip.style.top = `${tooltipY}px`;
        }

        gmp.updateTrackingMarker({ lat: point.lat, lng: point.lng, altitude: point.elevationM });

        if (shouldSeek) {
            setFollowCameraProgress(percent);
            if (tourScrubber) {
                tourScrubber.value = Math.round(percent * 1000);
            }
        }
    };

    elevationProfileContainer.addEventListener('pointerdown', (e) => {
        if (!currentActivityElevations || currentActivityElevations.length < 2) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        isScrubbing = true;
        activePointerId = e.pointerId;
        elevationProfileContainer.setPointerCapture?.(e.pointerId);
        updateFromClientX(e.clientX, true);
    });

    elevationProfileContainer.addEventListener('pointermove', (e) => {
        if (!currentActivityElevations || currentActivityElevations.length < 2) return;
        if (!isScrubbing && e.pointerType !== 'mouse') return;
        updateFromClientX(e.clientX, isScrubbing && e.pointerId === activePointerId);
    });

    const endScrub = (e) => {
        if (!isScrubbing || e.pointerId !== activePointerId) return;
        isScrubbing = false;
        activePointerId = null;
        if (elevationProfileContainer.hasPointerCapture?.(e.pointerId)) {
            elevationProfileContainer.releasePointerCapture(e.pointerId);
        }
        if (e.pointerType !== 'mouse') {
            hideElevationHover();
        }
    };

    elevationProfileContainer.addEventListener('pointerup', endScrub);
    elevationProfileContainer.addEventListener('pointercancel', endScrub);
    elevationProfileContainer.addEventListener('pointerleave', () => {
        if (!isScrubbing) {
            hideElevationHover();
        }
    });
}

// --- Camera & Speed Controls Sync ---
function syncSpeedPills(speed) {
    const pills = document.querySelectorAll('.speed-pill');
    pills.forEach((pill) => {
        const pillSpeed = parseFloat(pill.dataset.speed);
        const matches = Math.abs(pillSpeed - speed) < 0.01;
        pill.classList.toggle('is-active', matches);
        pill.setAttribute('aria-pressed', matches ? 'true' : 'false');
    });
    if (followCameraSpeedSlider) followCameraSpeedSlider.value = speed.toString();
    if (followCameraSpeedValue) followCameraSpeedValue.textContent = `${speed.toFixed(2)}x`;
}

function syncPresetPills(settings) {
    const activePreset = matchingCameraPreset(settings);
    const presetButtons = document.querySelectorAll('.camera-preset-btn');
    presetButtons.forEach((btn) => {
        const isActive = btn.dataset.preset === activePreset;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
}

function syncCameraControlsFromSettings() {
    const settings = getTourSettings();
    if (tourHeightSlider) tourHeightSlider.value = String(Math.round(settings.height));
    if (tourHeightValue) tourHeightValue.textContent = formatCameraLength(settings.height, useImperial);

    if (tourRangeSlider) tourRangeSlider.value = String(Math.round(settings.range));
    if (tourRangeValue) tourRangeValue.textContent = formatCameraLength(settings.range, useImperial);

    if (tourTiltSlider) tourTiltSlider.value = String(Math.round(settings.tilt));
    if (tourTiltValue) tourTiltValue.textContent = `${Math.round(settings.tilt)}°`;

    if (tourSmoothnessSlider) tourSmoothnessSlider.value = settings.smoothness.toFixed(2);
    if (tourSmoothnessValue) tourSmoothnessValue.textContent = settings.smoothness.toFixed(2);

    syncPresetPills(settings);
}

function initTourPlayer(urlState) {
    registerTourCallbacks(
        (progress, distanceElapsedKm) => {
            const totalDistance = currentActivityData?.distance || 0;
            const totalDistanceKm = totalDistance / 1000;
            const distanceElapsedMiles = distanceElapsedKm * MILES_PER_KM;
            const totalMiles = totalDistanceKm * MILES_PER_KM;

            if (tourScrubber) {
                tourScrubber.value = Math.round(progress * 1000);
            }

            const elapsedText = useImperial
                ? `${distanceElapsedMiles.toFixed(2)} / ${totalMiles.toFixed(2)} mi`
                : `${distanceElapsedKm.toFixed(2)} / ${totalDistanceKm.toFixed(2)} km`;

            if (tourDistanceElapsed) tourDistanceElapsed.textContent = elapsedText;
            if (theaterReadout) theaterReadout.textContent = elapsedText;

            if (elevationProgressLine && elevationProfileContainer) {
                const rect = elevationProfileContainer.getBoundingClientRect();
                elevationProgressLine.style.left = `${progress * rect.width}px`;
                elevationProgressLine.style.opacity = '1';
            }

            updateLiveTelemetry(distanceElapsedKm);
        },
        (state) => {
            debug(`Tour state changed: ${state}`);
            const telemetryDiv = document.getElementById('live-telemetry');
            const playLabel = state === 'playing' ? 'Pause tour' : 'Play tour';
            [tourPlayBtn, theaterPlayBtn].forEach((btn) => btn?.setAttribute('aria-label', playLabel));
            if (state === 'playing') {
                playIcon?.classList.add('hidden');
                pauseIcon?.classList.remove('hidden');
                theaterPlayIcon?.classList.add('hidden');
                theaterPauseIcon?.classList.remove('hidden');
                if (tourStopBtn) tourStopBtn.disabled = false;
                if (theaterStopBtn) theaterStopBtn.disabled = false;
                telemetryDiv?.classList.remove('hidden');
            } else if (state === 'paused') {
                playIcon?.classList.remove('hidden');
                pauseIcon?.classList.add('hidden');
                theaterPlayIcon?.classList.remove('hidden');
                theaterPauseIcon?.classList.add('hidden');
                if (tourStopBtn) tourStopBtn.disabled = false;
                if (theaterStopBtn) theaterStopBtn.disabled = false;
                telemetryDiv?.classList.remove('hidden');
            } else if (state === 'stopped') {
                playIcon?.classList.remove('hidden');
                pauseIcon?.classList.add('hidden');
                theaterPlayIcon?.classList.remove('hidden');
                theaterPauseIcon?.classList.add('hidden');
                if (tourStopBtn) tourStopBtn.disabled = true;
                if (theaterStopBtn) theaterStopBtn.disabled = true;
                if (elevationProgressLine) elevationProgressLine.style.opacity = '0';
                telemetryDiv?.classList.add('hidden');
                toggleTheaterMode(false);
            }
        }
    );

    tourScrubber?.addEventListener('input', (e) => {
        const progress = parseInt(e.target.value, 10) / 1000;
        setFollowCameraProgress(progress);
    });

    tourPlayBtn?.addEventListener('click', () => {
        const state = getTourState();
        if (state.active) {
            pauseFollowCamera();
        } else {
            playFollowCamera(currentRouteCoords);
        }
    });

    tourStopBtn?.addEventListener('click', () => {
        stopFollowCamera();
    });

    const initialSpeed = urlState?.cameraSpeed !== null && urlState?.cameraSpeed !== undefined ? urlState.cameraSpeed : 1.0;
    setFollowCameraSpeed(initialSpeed);
    syncSpeedPills(initialSpeed);

    document.querySelectorAll('.speed-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
            const val = parseFloat(pill.dataset.speed);
            if (!Number.isFinite(val)) return;
            setFollowCameraSpeed(val);
            syncSpeedPills(val);
            updateUrlState();
        });
    });

    document.querySelectorAll('.camera-preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const preset = CAMERA_PRESETS[btn.dataset.preset];
            if (!preset) return;
            setTourSettings(preset);
            syncCameraControlsFromSettings();
            updateUrlState();
        });
    });

    followCameraSpeedSlider?.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        setFollowCameraSpeed(val);
        syncSpeedPills(val);
        updateUrlState();
    });

    tourHeightSlider?.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        setTourSettings({ height: val });
        syncCameraControlsFromSettings();
        updateUrlState();
    });

    tourRangeSlider?.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        setTourSettings({ range: val });
        syncCameraControlsFromSettings();
        updateUrlState();
    });

    tourTiltSlider?.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        setTourSettings({ tilt: val });
        syncCameraControlsFromSettings();
        updateUrlState();
    });

    tourSmoothnessSlider?.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        setTourSettings({ smoothness: val });
        syncCameraControlsFromSettings();
        updateUrlState();
    });

    syncCameraControlsFromSettings();
}

function setInitialDateInputs(urlState) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(today.getDate() - 90);

    const formatDate = (date) => {
        const year = date.getFullYear();
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    if (startDateInput) startDateInput.value = urlState?.startDate || formatDate(ninetyDaysAgo);
    if (endDateInput) endDateInput.value = urlState?.endDate || formatDate(tomorrow);
    if (activityCountInput && urlState?.count) activityCountInput.value = String(urlState.count);
}

initApp();
