import { X } from 'lucide-react';
import { JsonNode } from './JsonNode';
import { CARD, SECTION_LABEL } from '../lib/theme';
import type { JsonValue, Row } from '../types';

function Section({ label, value }: { label: string; value: JsonValue | undefined }) {
  const entries = value && typeof value === 'object' ? Object.entries(value) : [];
  return (
    <>
      <h3 className={`${SECTION_LABEL} mt-4 first:mt-0`}>{label}</h3>
      {entries.length ? (
        <div className="mt-2 font-mono text-xs leading-relaxed text-slate-700">
          {entries.map(([key, entryValue]) => (
            <JsonNode key={key} k={key} value={entryValue} />
          ))}
        </div>
      ) : (
        <p className="mt-2 text-xs text-slate-500">None</p>
      )}
    </>
  );
}

export function RowDetail({ row, onClose }: { row: Row; onClose: () => void }) {
  return (
    <aside className={`${CARD} sticky top-4 max-h-[calc(100vh-2rem)] w-96 shrink-0 overflow-hidden`} aria-label="Row detail">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div>
          <p className={SECTION_LABEL}>03 / DETAIL</p>
          <h2 className="text-base text-slate-900">Row detail</h2>
        </div>
        <button
          type="button"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50"
          aria-label="Close row detail"
          onClick={onClose}
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="overflow-auto px-4 py-3">
        <Section label="Attributes" value={row.attributes} />
        <Section label="Metadata tags" value={row.metadata_tags} />
      </div>
    </aside>
  );
}
