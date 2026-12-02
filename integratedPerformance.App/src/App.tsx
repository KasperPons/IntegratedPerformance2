import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { EndpointExplorer } from './components/EndpointExplorer';
import { BADGE, BADGE_TONE, type BadgeTone, primaryButtonClass, inputClass } from './lib/theme';
import vestasLogo from './resources/vestas-logo.svg';
import type { Endpoint, EnvironmentInfo } from './types';

const TABS = [
  { id: 'external', label: 'Explorer' },
  { id: 'internal', label: 'VE Downstream' },
];

const SWAGGER_URL = 'http://localhost:5399/swagger';

function withEnvironment(query: string, environment: string | null): string {
  const params = new URLSearchParams(query);
  params.set('environment', environment ?? '');
  return params.toString();
}

export function App() {
  const [activeTab, setActiveTab] = useState('external');
  const [environments, setEnvironments] = useState<EnvironmentInfo[]>([]);
  const [selectedEnvironment, setSelectedEnvironment] = useState('');
  const [activeEnvironment, setActiveEnvironment] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [credentialSource, setCredentialSource] = useState('');
  const [environmentError, setEnvironmentError] = useState('');

  useEffect(() => {
    fetch('/api/environments')
      .then((response) => {
        if (!response.ok) throw new Error('Could not load environments.');
        return response.json() as Promise<EnvironmentInfo[]>;
      })
      .then((list) => {
        setEnvironments(list);
        const initial = list.find((entry) => entry.name === 'DEV') ?? list[0];
        if (initial) {
          setSelectedEnvironment(initial.name);
          void loadEnvironment(initial.name);
        }
      })
      .catch((error: unknown) => setEnvironmentError(error instanceof Error ? error.message : String(error)));
  }, []);

  async function loadEnvironment(name: string) {
    setConnecting(true);
    setActiveEnvironment(null);
    setCredentialSource('');
    setEnvironmentError('');
    try {
      const response = await fetch(`/api/environments/${encodeURIComponent(name)}/connect`, { method: 'POST' });
      const payload = (await response.json()) as { error?: string; source?: string };
      if (!response.ok) throw new Error(payload.error || `Request failed (HTTP ${response.status}).`);
      setActiveEnvironment(name);
      setCredentialSource(payload.source ?? '');
    } catch (error: unknown) {
      setEnvironmentError(error instanceof Error ? error.message : String(error));
    } finally {
      setConnecting(false);
    }
  }

  function buildExternalLoadUrl(endpoint: Endpoint, query: string): string {
    return `/api/external/load?id=${encodeURIComponent(endpoint.id)}&${withEnvironment(query, activeEnvironment)}`;
  }

  // Internal endpoint paths are API-relative (for example /internal/power-curves), so the /api prefix is added here.
  function buildInternalLoadUrl(endpoint: Endpoint, query: string): string {
    return `/api${endpoint.path}?${withEnvironment(query, activeEnvironment)}`;
  }

  const environmentStatus = connecting
    ? 'Loading...'
    : environmentError || (activeEnvironment ? `${activeEnvironment} loaded` : 'No environment loaded');

  const credentialBadge: { text: string; tone: BadgeTone } | null = credentialSource
    ? credentialSource === 'keyvault'
      ? { text: 'Key Vault accessed', tone: 'success' }
      : { text: 'Key Vault not used: fallback credentials', tone: 'warning' }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white shadow-[0_2px_2px_rgb(0_0_0/0.08)]">
        <header className="flex h-[3.25rem] shrink-0 items-center justify-between gap-4 bg-white px-4">
          <div className="flex min-w-0 items-center gap-3">
            <img src={vestasLogo} alt="Vestas" className="h-5 w-auto" />
            <h1 className="border-l border-slate-300 pl-3 text-xl text-slate-900">Integrated Performance</h1>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {credentialBadge && (
              <span className={`${BADGE} ${BADGE_TONE[credentialBadge.tone]}`} role="status">
                {credentialBadge.text}
              </span>
            )}
            <select
              aria-label="Environment"
              value={selectedEnvironment}
              disabled={!environments.length || connecting}
              onChange={(event) => setSelectedEnvironment(event.target.value)}
              className={`${inputClass} w-36`}
            >
              {environments.map((entry) => (
                <option key={entry.name} value={entry.name} disabled={!entry.configured}>
                  {entry.configured ? entry.name : `${entry.name} (not configured)`}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`${primaryButtonClass} h-8 gap-2`}
              disabled={!selectedEnvironment || connecting}
              onClick={() => void loadEnvironment(selectedEnvironment)}
            >
              {connecting && <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
              <span>Load</span>
            </button>
            <span
              className={`max-w-[18rem] truncate text-xs ${environmentError ? 'text-red-700' : activeEnvironment ? 'text-emerald-700' : 'text-slate-600'}`}
              role="status"
              aria-live="polite"
              title={environmentStatus}
            >
              {environmentStatus}
            </span>
          </div>
        </header>
        <nav className="flex h-11 shrink-0 items-stretch border-t border-slate-100 bg-white pl-4 pr-4" role="tablist" aria-label="Sections">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`page-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center border-b-[3px] px-3 text-[13px] font-bold transition-colors ${
                activeTab === tab.id ? 'border-vestas-600 text-vestas-600' : 'border-transparent text-slate-900 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <a
            className="ml-auto flex items-center gap-1 px-3 text-[13px] font-bold text-vestas-600 hover:underline"
            href={SWAGGER_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Swagger
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </nav>
      </div>

      <div className="flex min-h-0 flex-1 flex-col" id="page-external" role="tabpanel" aria-label="Explorer" hidden={activeTab !== 'external'}>
        <EndpointExplorer key={`external-${activeEnvironment}`} environment={activeEnvironment} endpointsUrl="/api/external/endpoints" buildLoadUrl={buildExternalLoadUrl} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col" id="page-internal" role="tabpanel" aria-label="VE Downstream" hidden={activeTab !== 'internal'}>
        <EndpointExplorer key={`internal-${activeEnvironment}`} environment={activeEnvironment} endpointsUrl="/api/internal/endpoints" buildLoadUrl={buildInternalLoadUrl} />
      </div>
    </div>
  );
}
