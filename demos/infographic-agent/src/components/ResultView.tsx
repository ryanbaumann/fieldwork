import React from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { AspectRatio, VisualMode } from '../types.ts';
import { getModeLabel, getModelLabel } from '../utils/studio.ts';

interface ResultViewProps {
  imageUrl: string;
  topic: string;
  mode: VisualMode;
  aspect: AspectRatio;
  model: string;
}

export const ResultView: React.FC<ResultViewProps> = ({
  imageUrl,
  topic,
  mode,
  aspect,
  model,
}) => {
  const isSafeImageUrl = (url: string) =>
    url.startsWith('data:image/') || url.startsWith('https://');

  const handleDownload = () => {
    if (!isSafeImageUrl(imageUrl)) {
      return;
    }
    const link = document.createElement('a');
    link.href = imageUrl;
    const cleanSlug =
      topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'infographic';
    link.download = `${cleanSlug}-${aspect.replace(':', 'x')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenNewTab = () => {
    if (!isSafeImageUrl(imageUrl)) {
      return;
    }
    const win = window.open('about:blank', '_blank');
    if (win) {
      win.opener = null;
      const img = win.document.createElement('img');
      img.src = imageUrl;
      img.alt = topic ? `Infographic for ${topic}` : 'Infographic';
      img.style.maxWidth = '100%';
      img.style.height = 'auto';
      img.style.display = 'block';
      win.document.documentElement.style.colorScheme = 'light dark';
      win.document.body.style.margin = '0';
      win.document.body.style.backgroundColor = 'Canvas';
      win.document.body.replaceChildren(img);
    }
  };

  return (
    <div className="result-display">
      <div className="image-preview-wrapper">
        <img
          src={imageUrl}
          alt={topic ? `Infographic for ${topic}` : 'Generated infographic'}
          className="infographic-image"
        />
      </div>

      <div className="image-actions-bar">
        <div className="result-meta">
          {aspect} · {getModeLabel(mode)} · {getModelLabel(model)}
        </div>

        <div className="result-action-buttons">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenNewTab}
            title="Open image in new tab"
          >
            <ExternalLink size={14} aria-hidden="true" />
            <span>Open</span>
          </button>
          <button
            type="button"
            className="btn-primary btn-primary-compact"
            onClick={handleDownload}
          >
            <Download size={14} aria-hidden="true" />
            <span>Download</span>
          </button>
        </div>
      </div>
    </div>
  );
};
