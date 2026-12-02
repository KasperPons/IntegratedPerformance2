import { useId, useRef, type FormEvent } from 'react';
import type { Endpoint } from '../types';
import { BADGE, BADGE_TONE, CARD, CARD_HEADER, SECTION_LABEL, inputClass, labelClass, primaryButtonClass } from '../lib/theme';

interface RequestFormProps {
  endpoints: Endpoint[];
  endpointId: string;
  onEndpointChange: (id: string) => void;
  onSubmit: (values: Record<string, string>, body: string) => void;
  loading: boolean;
}

export function RequestForm({ endpoints, endpointId, onEndpointChange, onSubmit, loading }: RequestFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const endpointSelectId = useId();
  const endpoint = endpoints.find((entry) => entry.id === endpointId);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(formRef.current!).entries()) as Record<string, string>;
    const body = values.requestBody ?? '';
    delete values.requestBody;
    delete values.endpoint;
    onSubmit(values, body);
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={CARD}>
      <div className={CARD_HEADER}>
        <div>
          <p className={SECTION_LABEL}>01 / REQUEST</p>
          <h2 className="text-base text-slate-900">Explore an endpoint</h2>
        </div>
        <span className={`${BADGE} ${BADGE_TONE.info}`}>{endpoint?.method ?? 'GET'}</span>
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className={`${labelClass} min-w-[18rem] flex-1`} htmlFor={endpointSelectId}>
            Endpoint
            <select
              id={endpointSelectId}
              name="endpoint"
              required
              disabled={!endpoints.length}
              value={endpointId}
              onChange={(event) => onEndpointChange(event.target.value)}
              className={inputClass}
            >
              {!endpoints.length && <option value="">Loading endpoints...</option>}
              {endpoints.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.group} / {entry.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={primaryButtonClass} disabled={!endpoints.length || loading}>
            {loading && <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
            <span>{loading ? 'Loading' : 'Load'}</span>
          </button>
        </div>
        {endpoint?.description && <p className="text-xs leading-relaxed text-slate-500">{endpoint.description}</p>}
        <div key={endpointId} className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(endpoint?.params ?? []).map((param) => (
            <label key={param.key} className={labelClass}>
              {param.key}
              {param.required ? ' *' : ''}
              <input
                name={param.key}
                defaultValue={param.value && !param.value.includes('{{') ? param.value : ''}
                required={param.required}
                autoComplete="off"
                placeholder={param.key === 'ids' || param.key === 'curveIds' ? 'ID, or comma-separated IDs' : undefined}
                className={inputClass}
              />
            </label>
          ))}
        </div>
        {endpoint?.method === 'POST' && (
          <label key={`body-${endpointId}`} className={labelClass}>
            JSON request body
            <textarea name="requestBody" required defaultValue={endpoint.body ?? ''} rows={12}
              spellCheck={false} className="min-w-0 rounded-md border bg-white p-3 font-mono text-xs text-slate-900" />
            {endpoint.id !== 'Attributes/IP attribute sets' && (
              <span className="text-amber-700">This request can change upstream data. Review the example body before sending.</span>
            )}
          </label>
        )}
      </div>
    </form>
  );
}
