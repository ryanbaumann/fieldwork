import { EVAL_PROMPTS, TRAINING_RUNS } from './evalData.js';
import { analyzeVoiceMetrics } from './metrics.js';

// State
let currentPromptIndex = 0;
const promptStates = new Map();

// Tab Navigation (WAI-ARIA Tabs Pattern)
function setupTabs() {
  const tabList = document.querySelector('[role="tablist"]');
  const tabBtns = Array.from(document.querySelectorAll('[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  if (!tabList || tabBtns.length === 0) return;

  function activateTab(targetBtn, { focus = false } = {}) {
    tabBtns.forEach((btn) => {
      const isSelected = btn === targetBtn;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });

    const targetPanelId = targetBtn.getAttribute('aria-controls');
    tabPanels.forEach((panel) => {
      const isMatch = panel.id === targetPanelId;
      panel.classList.toggle('active', isMatch);
      panel.hidden = !isMatch;
    });

    if (focus) targetBtn.focus();
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn));
  });

  tabList.addEventListener('keydown', (e) => {
    const currentIndex = tabBtns.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabBtns.length;
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabBtns.length) % tabBtns.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = tabBtns.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      activateTab(tabBtns[nextIndex], { focus: true });
    }
  });
}

// Blind Arena Implementation
function getPromptState(index) {
  if (!promptStates.has(index)) {
    const flip = Math.random() >= 0.5;
    promptStates.set(index, {
      mapping: {
        A: flip ? 'round1Model' : 'baseModel',
        B: flip ? 'baseModel' : 'round1Model'
      },
      votedSlot: null,
      votedModel: null,
      revealed: false
    });
  }
  return promptStates.get(index);
}

function setupArena() {
  const promptSelect = document.getElementById('prompt-select');
  if (!promptSelect) return;

  promptSelect.replaceChildren();
  EVAL_PROMPTS.forEach((p, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = `${idx + 1}/${EVAL_PROMPTS.length} · ${p.task}: ${p.context}`;
    promptSelect.appendChild(opt);
  });

  promptSelect.addEventListener('change', (e) => {
    currentPromptIndex = parseInt(e.target.value, 10) || 0;
    renderArenaPrompt();
  });

  document.getElementById('btn-reveal')?.addEventListener('click', revealArena);
  document.getElementById('btn-next-prompt')?.addEventListener('click', nextArenaPrompt);
  document.getElementById('btn-next-prompt-bottom')?.addEventListener('click', nextArenaPrompt);

  document.getElementById('vote-a')?.addEventListener('click', () => recordVote('A'));
  document.getElementById('vote-b')?.addEventListener('click', () => recordVote('B'));

  renderArenaPrompt();
}

function renderArenaPrompt() {
  const item = EVAL_PROMPTS[currentPromptIndex];
  if (!item) return;

  const state = getPromptState(currentPromptIndex);

  const taskTag = document.getElementById('current-task-tag');
  const promptText = document.getElementById('current-prompt-text');
  if (taskTag) taskTag.textContent = item.task;
  if (promptText) promptText.textContent = item.prompt;

  const textA = item[state.mapping.A];
  const textB = item[state.mapping.B];
  renderModelCard('a', textA, analyzeVoiceMetrics(textA));
  renderModelCard('b', textB, analyzeVoiceMetrics(textB));

  if (state.revealed) {
    applyRevealUI(state, item);
  } else {
    resetBlindUI();
  }

  updateArenaTally();
}

function renderModelCard(slot, text, metrics) {
  const outputEl = document.getElementById(`output-${slot}`);
  if (outputEl) outputEl.textContent = text;

  const stdevEl = document.getElementById(`stdev-${slot}`);
  if (stdevEl) {
    stdevEl.textContent = metrics.sentenceLengthStdev === null ? '–' : String(metrics.sentenceLengthStdev);
  }

  const emDashEl = document.getElementById(`emdash-${slot}`);
  if (emDashEl) {
    emDashEl.textContent = String(metrics.emDashCount);
    emDashEl.className = `metric-val ${metrics.emDashCount === 0 ? 'metric-good' : 'metric-alert'}`;
  }

  const buzzEl = document.getElementById(`buzzwords-${slot}`);
  if (buzzEl) {
    buzzEl.textContent = String(metrics.buzzwords.length);
    buzzEl.className = `metric-val ${metrics.buzzwords.length === 0 ? 'metric-good' : 'metric-alert'}`;
  }
}

function resetBlindUI() {
  ['a', 'b'].forEach((slot) => {
    const card = document.getElementById(`card-${slot}`);
    card?.classList.remove('revealed', 'is-tuned', 'is-picked');

    const metricsStrip = document.getElementById(`metrics-${slot}`);
    if (metricsStrip) metricsStrip.hidden = true;

    const badges = document.getElementById(`badges-${slot}`);
    if (badges) {
      const pill = document.createElement('span');
      pill.className = 'status-pill';
      pill.textContent = 'Hidden';
      badges.replaceChildren(pill);
    }

    const voteBtn = document.getElementById(`vote-${slot}`);
    if (voteBtn) {
      voteBtn.disabled = false;
      voteBtn.classList.remove('selected');
      voteBtn.setAttribute('aria-pressed', 'false');
    }
  });

  const revealBtn = document.getElementById('btn-reveal');
  if (revealBtn) revealBtn.disabled = false;

  const verdictBox = document.getElementById('arena-verdict-box');
  if (verdictBox) {
    verdictBox.dataset.state = 'blind';
    const placeholder = document.createElement('p');
    placeholder.className = 'verdict-placeholder';
    placeholder.textContent = 'Pick A or B to vote blind, or reveal labels to inspect style metrics and the saved reference.';
    verdictBox.replaceChildren(placeholder);
  }
}

function recordVote(slot) {
  const state = getPromptState(currentPromptIndex);
  if (state.revealed) return;

  state.votedSlot = slot;
  state.votedModel = state.mapping[slot];
  revealArena();
}

function revealArena() {
  const state = getPromptState(currentPromptIndex);
  if (state.revealed) return;

  state.revealed = true;
  applyRevealUI(state, EVAL_PROMPTS[currentPromptIndex]);
  updateArenaTally();
}

function applyRevealUI(state, item) {
  ['A', 'B'].forEach((upperSlot) => {
    const lowerSlot = upperSlot.toLowerCase();
    const isTuned = state.mapping[upperSlot] === 'round1Model';
    const isPicked = state.votedSlot === upperSlot;

    const card = document.getElementById(`card-${lowerSlot}`);
    card?.classList.add('revealed');
    card?.classList.toggle('is-tuned', isTuned);
    card?.classList.toggle('is-picked', isPicked);

    const metricsStrip = document.getElementById(`metrics-${lowerSlot}`);
    if (metricsStrip) metricsStrip.hidden = false;

    const badges = document.getElementById(`badges-${lowerSlot}`);
    if (badges) {
      const pills = [];
      if (isPicked) {
        const pickPill = document.createElement('span');
        pickPill.className = 'status-pill status-pill--picked';
        pickPill.textContent = 'Your pick';
        pills.push(pickPill);
      }
      const modelPill = document.createElement('span');
      modelPill.className = `status-pill ${isTuned ? 'status-pill--tuned' : 'status-pill--base'}`;
      modelPill.textContent = isTuned ? 'Fine-tuned · Gemma 4 26B' : 'Base · Gemma 4 26B';
      pills.push(modelPill);
      badges.replaceChildren(...pills);
    }

    const voteBtn = document.getElementById(`vote-${lowerSlot}`);
    if (voteBtn) {
      voteBtn.disabled = true;
      voteBtn.classList.toggle('selected', isPicked);
      voteBtn.setAttribute('aria-pressed', String(isPicked));
    }
  });

  const revealBtn = document.getElementById('btn-reveal');
  if (revealBtn) revealBtn.disabled = true;

  const verdictBox = document.getElementById('arena-verdict-box');
  if (verdictBox && item) {
    verdictBox.dataset.state = 'revealed';
    const title = document.createElement('span');
    title.className = 'verdict-title';
    if (state.votedSlot) {
      const pickedLabel = state.votedModel === 'round1Model' ? 'Fine-tuned' : 'Base';
      title.textContent = `Picked Output ${state.votedSlot} (${pickedLabel}). Saved reference example:`;
    } else {
      title.textContent = 'Model labels revealed. Saved reference example:';
    }

    const quote = document.createElement('span');
    quote.className = 'verdict-quote';
    quote.textContent = `"${item.groundTruth}"`;
    verdictBox.replaceChildren(title, quote);
  }
}

function updateArenaTally() {
  const tallyEl = document.getElementById('arena-tally');
  if (!tallyEl) return;

  let totalVotes = 0;
  let tunedVotes = 0;
  for (const state of promptStates.values()) {
    if (state.votedSlot) {
      totalVotes += 1;
      if (state.votedModel === 'round1Model') tunedVotes += 1;
    }
  }

  const progress = `${currentPromptIndex + 1} / ${EVAL_PROMPTS.length}`;
  tallyEl.textContent = totalVotes >= 1
    ? `${progress} · Blind score: Tuned ${tunedVotes}/${totalVotes}`
    : progress;
}

function nextArenaPrompt() {
  currentPromptIndex = (currentPromptIndex + 1) % EVAL_PROMPTS.length;
  const select = document.getElementById('prompt-select');
  if (select) select.value = String(currentPromptIndex);
  renderArenaPrompt();
}

// Draft Cleanup Implementation
function cleanDraft(raw) {
  if (!raw || typeof raw !== 'string') return '';

  return raw
    .replace(/\r\n/g, '\n')
    // Spoken fillers
    .replace(/\b(?:um+|uh+),?\s*/gi, '')
    .replace(/(?:^|(?<=[.!?]\s+))so,?\s+(?=[a-z])/gi, '')
    .replace(/\b(?:basically|actually|honestly|literally),?\s*/gi, '')
    .replace(/\b(?:I\s+)?just wanted to say(?:\s+that)?,?\s*/gi, '')
    .replace(/\b(?:kind of|sort of)\s+/gi, '')
    // Corporate / academic slop replacements
    .replace(/\bWe are (?:pleased|excited|thrilled|delighted) to announce\b/gi, 'We shipped')
    .replace(/\bdesigned to revolutionize\b/gi, 'built to improve')
    .replace(/\brevolutionize\b/gi, 'improve')
    .replace(/\b(?:in today's fast-paced digital world|in today's fast-paced world|in today's digital world),?\s*/gi, '')
    .replace(/\bIt is hypothesized that\s+/gi, '')
    .replace(/\bIt is important to (?:note|remember) that\s+/gi, '')
    .replace(/\bIt's important to note that\s+/gi, '')
    .replace(/\bdeveloper experience enhancements\b/gi, 'developer tooling improvements')
    .replace(/\byield statistically significant\b/gi, 'drive measurable')
    .replace(/\bstatistically significant\b/gi, 'measurable')
    .replace(/\bwhich represents a\b/gi, 'a')
    .replace(/\bmission-critical\b/gi, 'core')
    .replace(/\bparadigm shift\b/gi, 'shift')
    .replace(/\bcutting-edge\b/gi, 'new')
    .replace(/\bseamlessly\b/gi, 'directly')
    .replace(/\bleverage synergy across teams\b/gi, 'work together across teams')
    .replace(/\bleverage\b/gi, 'use')
    .replace(/\bsynergy\b/gi, 'alignment')
    .replace(/\bunparalleled\b/gi, 'high')
    .replace(/\bgame-changer\b/gi, 'major improvement')
    .replace(/\bdelve into\b/gi, 'examine')
    .replace(/\bfoster collaboration\b/gi, 'help teams work together')
    // Punctuation & capitalization normalization
    .replace(/\s*(?:—|--)\s*/g, ': ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/^\s*([a-z])/, (_, ch) => ch.toUpperCase())
    .replace(/([.!?]\s+)([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase())
    .trim();
}

function setupScrubber() {
  const inputEl = document.getElementById('scrubber-input');
  const outputEl = document.getElementById('scrubber-output');
  const btnClean = document.getElementById('btn-scrub');
  const btnExport = document.getElementById('btn-export-pair');
  const statusEl = document.getElementById('export-status');
  const chips = Array.from(document.querySelectorAll('.template-chip'));

  function setExportStatus(message, kind = '') {
    if (!statusEl) return;
    statusEl.setAttribute('role', kind === 'is-error' ? 'alert' : 'status');
    statusEl.className = `export-status${kind ? ` ${kind}` : ''}`;
    statusEl.textContent = message;
  }

  function applyCleanup() {
    if (!inputEl || !outputEl) return;
    outputEl.value = cleanDraft(inputEl.value);
    setExportStatus('');
    updateScrubberMetrics();
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      if (inputEl) {
        inputEl.value = chip.dataset.sample || '';
        applyCleanup();
      }
    });
  });

  inputEl?.addEventListener('input', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
    setExportStatus('');
    updateScrubberMetrics();
  });

  outputEl?.addEventListener('input', () => {
    setExportStatus('');
    updateScrubberMetrics();
  });

  btnClean?.addEventListener('click', applyCleanup);

  btnExport?.addEventListener('click', () => {
    const inputVal = inputEl?.value.trim();
    const outputVal = outputEl?.value.trim();
    if (!inputVal || !outputVal) {
      setExportStatus('Enter both an input draft and an edited output before exporting.', 'is-error');
      return;
    }

    const pair = {
      messages: [
        {
          role: 'system',
          content: "You are Ryan Baumann's writing voice and editorial agent. You draft, edit, rewrite, critique, and present in his style: first person, active, direct. Growth-backwards framing (lead with the result, what shipped, then the lesson). Conversational but evidence-led. Use contractions. No em-dashes. No passive voice for your own work. When editing, preserve the author's intent while shifting register and structure to match Ryan's patterns."
        },
        {
          role: 'user',
          content: `[Task: Edit]\nRewrite this draft in Ryan's voice:\n${inputVal}`
        },
        {
          role: 'assistant',
          content: outputVal
        }
      ]
    };

    const filename = `voice_pair_${Date.now()}.jsonl`;
    const blob = new Blob([`${JSON.stringify(pair)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    setExportStatus(`Downloaded ${filename} (1 JSONL pair).`, 'is-success');
  });

  // Preload first template and apply cleanup immediately
  const firstChip = chips[0];
  if (firstChip && inputEl) {
    inputEl.value = firstChip.dataset.sample || '';
    applyCleanup();
  } else {
    updateScrubberMetrics();
  }
}

function updateScrubberMetrics() {
  const rawText = document.getElementById('scrubber-input')?.value || '';
  const outputText = document.getElementById('scrubber-output')?.value || '';
  const rawMetrics = analyzeVoiceMetrics(rawText);
  const metrics = analyzeVoiceMetrics(outputText);
  const removedBuzzwords = outputText.trim()
    ? rawMetrics.buzzwords.filter((bw) => !metrics.buzzwords.includes(bw))
    : [];

  document.getElementById('scrub-words').textContent = String(metrics.wordCount);
  document.getElementById('scrub-stdev').textContent = metrics.sentenceLengthStdev === null ? '–' : String(metrics.sentenceLengthStdev);

  const emDashEl = document.getElementById('scrub-emdashes');
  if (emDashEl) {
    emDashEl.textContent = String(metrics.emDashCount);
    emDashEl.className = `metric-val ${metrics.emDashCount === 0 ? 'metric-good' : 'metric-alert'}`;
  }

  const buzzEl = document.getElementById('scrub-buzzwords');
  if (buzzEl) {
    buzzEl.textContent = String(metrics.buzzwords.length);
    buzzEl.className = `metric-val ${metrics.buzzwords.length === 0 ? 'metric-good' : 'metric-alert'}`;
  }

  const buzzListEl = document.getElementById('scrub-buzzword-list');
  if (buzzListEl) {
    if (metrics.buzzwords.length > 0 && removedBuzzwords.length > 0) {
      buzzListEl.className = 'flagged-buzzwords has-flags';
      buzzListEl.textContent = `Flagged in output: ${metrics.buzzwords.join(', ')} · Removed: ${removedBuzzwords.join(', ')}`;
    } else if (metrics.buzzwords.length > 0) {
      buzzListEl.className = 'flagged-buzzwords has-flags';
      buzzListEl.textContent = `Flagged in output: ${metrics.buzzwords.join(', ')}`;
    } else if (removedBuzzwords.length > 0) {
      buzzListEl.className = 'flagged-buzzwords is-clean';
      buzzListEl.textContent = `Clean: removed ${removedBuzzwords.join(', ')}`;
    } else {
      buzzListEl.className = 'flagged-buzzwords';
      buzzListEl.textContent = 'No flagged buzzwords';
    }
  }

  // Render Rhythm Bar Chart
  const barsContainer = document.getElementById('rhythm-bars');
  if (barsContainer) {
    barsContainer.replaceChildren();
    if (metrics.sentenceLengths.length === 0) {
      barsContainer.setAttribute('aria-label', 'No sentences analyzed yet.');
      const empty = document.createElement('span');
      empty.className = 'rhythm-empty';
      empty.textContent = 'Type or load a sample draft to inspect sentence lengths.';
      barsContainer.appendChild(empty);
      return;
    }

    const summary = metrics.sentenceLengths
      .map((len, idx) => `sentence ${idx + 1} has ${len} words`)
      .join(', ');
    barsContainer.setAttribute('aria-label', `Sentence length spread across ${metrics.sentenceLengths.length} sentences: ${summary}.`);

    const maxLen = Math.max(...metrics.sentenceLengths, 20);
    const showLabels = metrics.sentenceLengths.length <= 12;

    metrics.sentenceLengths.forEach((len) => {
      const col = document.createElement('div');
      col.className = 'sentence-bar-col';

      const bar = document.createElement('div');
      bar.className = 'sentence-bar';
      const heightPercent = Math.max(8, Math.min(100, Math.round((len / maxLen) * 100)));
      bar.style.setProperty('--bar-h', `${heightPercent}%`);
      bar.title = `${len} words`;
      col.appendChild(bar);

      if (showLabels) {
        const label = document.createElement('span');
        label.className = 'sentence-bar-count';
        label.textContent = String(len);
        col.appendChild(label);
      }

      barsContainer.appendChild(col);
    });
  }
}

// Analytics SVG Chart & Table
function renderLossChart() {
  const svg = document.getElementById('loss-chart');
  const legend = document.getElementById('loss-chart-legend');
  if (!svg || !legend) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    if (text !== null) node.textContent = text;
    return node;
  };

  const width = 720;
  const height = 260;
  const pad = { top: 18, right: 20, bottom: 38, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxIter = Math.max(...TRAINING_RUNS.flatMap(r => r.lossHistory.map(p => p.iter)));
  const minLoss = 0.25;
  const maxLoss = 13;
  const logMin = Math.log10(minLoss);
  const logMax = Math.log10(maxLoss);

  const scaleX = (iter) => pad.left + (iter / maxIter) * plotW;
  const scaleY = (val) => {
    const clamped = Math.max(minLoss, Math.min(maxLoss, val));
    const ratio = (Math.log10(clamped) - logMin) / (logMax - logMin);
    return pad.top + plotH - ratio * plotH;
  };

  svg.replaceChildren();

  // Horizontal log gridlines & Y ticks
  const yTicks = [0.3, 0.5, 1, 2, 5, 12];
  yTicks.forEach((tick) => {
    const y = scaleY(tick);
    svg.appendChild(el('line', {
      x1: pad.left,
      y1: y.toFixed(1),
      x2: width - pad.right,
      y2: y.toFixed(1),
      class: 'chart-grid-line'
    }));
    svg.appendChild(el('text', {
      x: pad.left - 8,
      y: (y + 4).toFixed(1),
      'text-anchor': 'end',
      class: 'chart-label'
    }, String(tick)));
  });

  // Axes
  svg.appendChild(el('line', {
    x1: pad.left,
    y1: pad.top,
    x2: pad.left,
    y2: pad.top + plotH,
    class: 'chart-axis'
  }));
  svg.appendChild(el('line', {
    x1: pad.left,
    y1: pad.top + plotH,
    x2: width - pad.right,
    y2: pad.top + plotH,
    class: 'chart-axis'
  }));

  // X ticks
  [0, 100, 200, 300, 400].forEach((iter) => {
    const x = scaleX(iter);
    svg.appendChild(el('text', {
      x: x.toFixed(1),
      y: pad.top + plotH + 18,
      'text-anchor': 'middle',
      class: 'chart-label'
    }, String(iter)));
  });

  svg.appendChild(el('text', {
    x: pad.left + plotW / 2,
    y: height - 4,
    'text-anchor': 'middle',
    class: 'chart-axis-title'
  }, 'Training iteration'));

  svg.appendChild(el('text', {
    x: 14,
    y: pad.top + plotH / 2,
    'text-anchor': 'middle',
    transform: `rotate(-90 14 ${pad.top + plotH / 2})`,
    class: 'chart-axis-title'
  }, 'Val loss (log)'));

  // Plot each run
  legend.replaceChildren();
  const summaryParts = [];

  TRAINING_RUNS.forEach((run, idx) => {
    const runNum = idx + 1;
    const pts = run.lossHistory.filter(p => typeof p.valLoss === 'number');
    const pathData = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${scaleX(p.iter).toFixed(1)} ${scaleY(p.valLoss).toFixed(1)}`)
      .join(' ');

    svg.appendChild(el('path', {
      d: pathData,
      class: `chart-line chart-line--${runNum}`
    }));

    pts.forEach((p) => {
      svg.appendChild(el('circle', {
        cx: scaleX(p.iter).toFixed(1),
        cy: scaleY(p.valLoss).toFixed(1),
        r: 3,
        class: `chart-dot--${runNum}`
      }));
    });

    const lastIter = pts[pts.length - 1]?.iter ?? 0;
    summaryParts.push(`${run.round}: ${run.lossStart} to ${run.lossEnd} at iter ${lastIter}`);

    const li = document.createElement('li');
    li.className = 'chart-legend-item';
    const swatch = document.createElement('span');
    swatch.className = `legend-swatch legend-swatch--${runNum}`;
    swatch.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.textContent = `${run.round}: ${run.lossStart} → ${run.lossEnd}`;
    li.append(swatch, text);
    legend.appendChild(li);
  });

  svg.setAttribute('aria-label', `Validation loss curves across four training rounds. ${summaryParts.join('; ')}.`);
}

function setupAnalytics() {
  renderLossChart();

  const tbody = document.getElementById('training-runs-tbody');
  if (!tbody) return;

  tbody.replaceChildren();
  TRAINING_RUNS.forEach((run) => {
    const tr = document.createElement('tr');

    const tdRound = document.createElement('td');
    tdRound.className = 'run-round-cell';
    tdRound.dataset.label = 'Round';
    tdRound.textContent = run.round;

    const tdModel = document.createElement('td');
    tdModel.dataset.label = 'Model';
    tdModel.textContent = run.model;

    const tdLoss = document.createElement('td');
    tdLoss.dataset.label = 'Val loss';
    tdLoss.append(document.createTextNode(`${run.lossStart} → `));
    const spanLoss = document.createElement('span');
    spanLoss.className = 'loss-end-val';
    spanLoss.textContent = String(run.lossEnd);
    tdLoss.append(spanLoss);

    const tdMem = document.createElement('td');
    tdMem.dataset.label = 'Peak memory';
    tdMem.textContent = run.peakMemory;

    const tdNotes = document.createElement('td');
    tdNotes.className = 'run-notes-cell';
    tdNotes.dataset.label = 'Notes';
    tdNotes.textContent = run.notes;

    tr.append(tdRound, tdModel, tdLoss, tdMem, tdNotes);
    tbody.appendChild(tr);
  });
}

// Initialize on Load
document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupArena();
  setupScrubber();
  setupAnalytics();
});
