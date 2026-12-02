import { useEffect, useState } from 'react';
import { RequestForm } from './RequestForm';
import { ResultsTable } from './ResultsTable';
import { RowDetail } from './RowDetail';
import { JsonViewerButton, JsonViewerDialog } from './JsonViewer';
import { findRows } from '../lib/jsonUtils';
import { CARD, CARD_HEADER, SECTION_LABEL } from '../lib/theme';
import type { Endpoint, JsonValue, LoadResponse, MessageState, Row } from '../types';

interface EndpointExplorerProps {
  endpointsUrl: string;
  environment: string | null;
  buildLoadUrl: (endpoint: Endpoint, query: string) => string;
}

const EXPANDABLE_ENDPOINT_IDS = new Set([
  'Power curves/List power curves',
  'Thrust curves/List thrust curves',
  'Noise curves/List noise curves',
  'Load models/List load models',
]);
const EXPANDABLE_COLUMNS = ['attributes', 'metadata_tags'];

const MESSAGE_TONE: Record<MessageState, string> = {
  '': 'text-slate-500',
  empty: 'text-slate-500',
  error: 'text-red-700',
};

export function EndpointExplorer({ endpointsUrl, environment, buildLoadUrl }: EndpointExplorerProps) {
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [endpointId, setEndpointId] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('Select an endpoint to begin');
  const [messageText, setMessageText] = useState('Choose an endpoint and load its data.');
  const [messageState, setMessageState] = useState<MessageState>('');
  const [data, setData] = useState<JsonValue | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [selectedRow, setSelectedRow] = useState<Row | null>(null);
  const [jsonViewerOpen, setJsonViewerOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(endpointsUrl)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load endpoints.');
        return response.json() as Promise<Endpoint[]>;
      })
      .then((list) => {
        if (cancelled) return;
        setEndpoints(list);
        if (list.length) {
          setEndpointId(list[0].id);
          setStatus('Ready');
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setMessageText(error instanceof Error ? error.message : String(error));
        setMessageState('error');
        setStatus('Unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, [endpointsUrl]);

  function resetResults() {
    setData(null);
    setRows([]);
    setSelectedRow(null);
    setJsonViewerOpen(false);
    setVisibleCount(0);
    setMessageText('Choose an endpoint and load its data.');
    setMessageState('');
  }

  function handleEndpointChange(id: string) {
    setEndpointId(id);
    resetResults();
    setStatus('Ready');
  }

  async function handleSubmit(values: Record<string, string>, body: string) {
    const endpoint = endpoints.find((entry) => entry.id === endpointId);
    if (!endpoint) return;
    resetResults();
    if (!environment) {
      setMessageText('Select an environment and click Load in the header first.');
      setMessageState('error');
      setStatus('No environment');
      return;
    }
    if (endpoint.method === 'POST' && endpoint.id !== 'Attributes/IP attribute sets' &&
        !window.confirm('This request can change upstream data. Send it?')) return;
    setMessageText('Waiting for response...');
    setStatus(`Loading ${endpoint.name}`);
    setLoading(true);
    try {
      const query = new URLSearchParams(values).toString();
      const response = endpoint.method === 'POST'
        ? await fetch('/api/external/load', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: endpoint.id, environment, values, body }),
          })
        : await fetch(buildLoadUrl(endpoint, query));
      const payload = (await response.json()) as LoadResponse;
      if (!response.ok) throw new Error(payload.error || `Request failed (HTTP ${response.status}).`);
      const selectedRows = findRows(payload.data);
      const nextRows: Row[] = selectedRows.map((entry) =>
        entry && typeof entry === 'object' && !Array.isArray(entry) ? entry : { value: entry },
      );
      setData(payload.data);
      setRows(nextRows);
      if (!nextRows.length) {
        setMessageText('The response contains no rows.');
        setMessageState('empty');
      }
      setStatus(`${endpoint.name} / HTTP ${payload.status}`);
    } catch (error: unknown) {
      setMessageText(error instanceof Error ? error.message : String(error));
      setMessageState('error');
      setStatus('Request failed');
    } finally {
      setLoading(false);
    }
  }

  const hasData = data !== null;
  const showMessage = rows.length === 0;

  return (
    <div className="flex min-w-0 flex-1 items-start gap-4 p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <RequestForm
          endpoints={endpoints}
          endpointId={endpointId}
          onEndpointChange={handleEndpointChange}
          onSubmit={handleSubmit}
          loading={loading}
        />

        <section className={CARD} aria-label="Results">
          <div className={CARD_HEADER}>
            <div>
              <p className={SECTION_LABEL}>02 / RESPONSE</p>
              <h2 className="text-base text-slate-900">
                Results{' '}
                {hasData && <span className="text-sm text-slate-500">{`${visibleCount} / ${rows.length} loaded`}</span>}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {hasData && <JsonViewerButton onClick={() => setJsonViewerOpen(true)} />}
              <span className="text-xs text-slate-600" role="status" aria-live="polite">{status}</span>
            </div>
          </div>
          {showMessage && <div className={`px-4 py-6 text-center text-xs ${MESSAGE_TONE[messageState]}`}>{messageText}</div>}
          {!showMessage && (
            <div className="flex flex-col">
              <ResultsTable
                key={endpointId}
                rows={rows}
                selectedRow={selectedRow}
                expandableColumns={EXPANDABLE_ENDPOINT_IDS.has(endpointId) ? EXPANDABLE_COLUMNS : []}
                onRowSelect={setSelectedRow}
                onVisibleCountChange={setVisibleCount}
              />
            </div>
          )}
        </section>
      </div>

      {selectedRow && <RowDetail row={selectedRow} onClose={() => setSelectedRow(null)} />}
      {jsonViewerOpen && data !== null && <JsonViewerDialog data={data} onClose={() => setJsonViewerOpen(false)} />}
    </div>
  );
}
