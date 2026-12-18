import React from 'react';
import { Key, CheckCircle2 } from 'lucide-react';

interface HeaderProps {
  apiKey: string | null;
  onOpenKeyDialog: () => void;
}

export const Header: React.FC<HeaderProps> = ({ apiKey, onOpenKeyDialog }) => {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="brand-group">
          <a href="/" className="back-to-home" title="Back to Fieldwork">
            ← Fieldwork
          </a>
          <h1 className="brand-title">Infographic Agent</h1>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="key-status-btn"
            onClick={onOpenKeyDialog}
            title={apiKey ? 'Using your Gemini API key' : 'Using the shared daily allowance'}
            aria-label={apiKey ? 'Manage personal Gemini API key' : 'Connect a Gemini API key'}
          >
            {apiKey ? (
              <>
                <CheckCircle2 size={15} className="key-status-icon-active" aria-hidden="true" />
                <span className="key-status-label">Your key</span>
                <span className="status-dot active" aria-hidden="true" />
              </>
            ) : (
              <>
                <Key size={15} aria-hidden="true" />
                <span className="key-status-label">AI key</span>
                <span className="status-dot" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
