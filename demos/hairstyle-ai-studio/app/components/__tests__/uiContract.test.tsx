import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { StepUpload } from '../StepUpload';
import { StepStyle } from '../StepStyle';
import { StepResult } from '../StepResult';
import { LoadingView } from '../LoadingView';
import { SalonBriefModal } from '../SalonBriefModal';
import { StyleGrid } from '../StyleGrid';

describe('Hairstyle Studio UI contracts', () => {
  it('renders StepUpload with h1, 3 sample portraits, and no marketing slop', () => {
    const html = renderToStaticMarkup(
      <StepUpload
        images={{ front: null, side: null, back: null }}
        onUpload={() => {}}
        onClear={() => {}}
        onNext={() => {}}
        onJumpToResult={() => {}}
      />
    );

    expect(html).toContain('Try a hairstyle');
    expect(html).toContain('./images/optimized/women/italian-bob.jpg');
    expect(html).toContain('./images/optimized/men/textured-crop.jpg');
    expect(html).toContain('./images/optimized/women/wolf-cut.jpg');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('Face Mapping');
    expect(html).not.toContain('360° Matrix');
  });

  it('renders StepStyle without Video URL or Try Vibe overlay', () => {
    const html = renderToStaticMarkup(
      <StepStyle
        selectedStyle=""
        customPrompt=""
        setCustomPrompt={() => {}}
        onSelect={() => {}}
        styleReferenceImage={null}
        onStyleImageChange={() => {}}
        userImage="data:image/jpeg;base64,abc"
        apiKey=""
        onNext={() => {}}
        onBack={() => {}}
        generationMode="fast"
        onGenerationModeChange={() => {}}
        outputLayout="single"
        onOutputLayoutChange={() => {}}
      />
    );

    expect(html).toContain('Choose a style');
    expect(html).toContain('Options');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('Suggest');
    expect(html).not.toContain('Video URL');
    expect(html).not.toContain('Try Vibe');
  });

  it('renders StepResult with Original/Generated compare toggle and inline refinement banner', () => {
    const html = renderToStaticMarkup(
      <StepResult
        result={{
          id: '1',
          url: 'data:image/jpeg;base64,gen',
          prompt: 'Italian Bob',
          title: 'Italian Bob',
          timestamp: Date.now(),
        }}
        originalImage="data:image/jpeg;base64,orig"
        history={[
          {
            id: '1',
            url: 'data:image/jpeg;base64,gen',
            prompt: 'Italian Bob',
            title: 'Italian Bob',
            timestamp: Date.now(),
          },
        ]}
        onHistorySelect={() => {}}
        onRestart={() => {}}
        onRefine={async () => {}}
        isRefining={true}
        refinementPrompt="Shorter bangs"
        onCancelRefinement={() => {}}
        onCtaClick={() => {}}
        onDeleteHistoryItem={() => {}}
        onClearHistory={() => {}}
      />
    );

    expect(html).toContain('Your look');
    expect(html).toContain('Original');
    expect(html).toContain('Generated');
    expect(html).toContain('Refining…');
    expect(html).toContain('Shorter bangs');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('tabindex="-1"');
    expect(html).not.toContain('Explore Fieldwork');
    expect(html).not.toContain('role="button"');
  });

  it('renders LoadingView with active prompt, elapsed timer, and Cancel without 16/10 clipping', () => {
    const html = renderToStaticMarkup(
      <LoadingView
        userImage="data:image/jpeg;base64,orig"
        prompt="Wolf Cut"
        onCancel={() => {}}
      />
    );

    expect(html).toContain('Generating your hairstyle');
    expect(html).toContain('Wolf Cut');
    expect(html).toContain('0s elapsed');
    expect(html).toContain('Cancel');
    expect(html).not.toContain('aspect-[16/10]');
  });

  it('renders SalonBriefModal with .salon-brief-print outside any .no-print wrapper', () => {
    const html = renderToStaticMarkup(
      <SalonBriefModal
        isOpen={true}
        onClose={() => {}}
        result={{
          id: '1',
          url: 'data:image/jpeg;base64,gen',
          prompt: 'Italian Bob',
          title: 'Italian Bob',
          timestamp: 1,
        }}
      />
    );

    const printMarkerIndex = html.indexOf('salon-brief-print');
    expect(printMarkerIndex).toBeGreaterThan(-1);

    const voidTags = new Set(['img', 'input', 'br', 'hr', 'meta', 'link']);
    const openClassStack: string[] = [];
    const tagRegex = /<\/?([a-zA-Z0-9-]+)([^>]*)>/g;
    let printNodeClass = '';
    let match: RegExpExecArray | null;

    while ((match = tagRegex.exec(html)) !== null) {
      const [fullTag, rawTagName, attrs] = match;
      const tagName = rawTagName.toLowerCase();
      if (fullTag.startsWith('</')) {
        openClassStack.pop();
        continue;
      }

      const classMatch = /class="([^"]*)"/.exec(attrs);
      const classList = classMatch ? classMatch[1] : '';
      if (/\bsalon-brief-print\b/.test(classList)) {
        printNodeClass = classList;
        break;
      }

      const isSelfClosing = fullTag.endsWith('/>') || voidTags.has(tagName);
      if (!isSelfClosing) {
        openClassStack.push(classList);
      }
    }

    expect(printNodeClass).not.toMatch(/\bno-print\b/);
    expect(openClassStack.some((cls) => /\bno-print\b/.test(cls))).toBe(false);
  });

  it('renders StyleGrid with h2/h3 when title is omitted and h3/h4 when title is provided', () => {
    const withoutTitle = renderToStaticMarkup(
      <StyleGrid
        onSelect={() => {}}
        activeTab="All"
        onTabChange={() => {}}
      />
    );
    expect(withoutTitle).toContain('<h2 ');
    expect(withoutTitle).toContain('<h3 ');
    expect(withoutTitle).not.toContain('<h4 ');

    const withTitle = renderToStaticMarkup(
      <StyleGrid
        title="Presets"
        onSelect={() => {}}
        activeTab="All"
        onTabChange={() => {}}
      />
    );
    expect(withTitle).toContain('<h2 ');
    expect(withTitle).toContain('<h3 ');
    expect(withTitle).toContain('<h4 ');
  });
});
