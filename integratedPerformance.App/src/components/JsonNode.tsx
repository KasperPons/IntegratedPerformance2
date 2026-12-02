import type { JsonValue } from '../types';

interface JsonNodeProps {
  k?: string | number;
  value: JsonValue;
}

const VALUE_TONE: Record<string, string> = {
  string: 'text-emerald-700',
  number: 'text-blue-700',
  boolean: 'text-purple-700',
  null: 'text-slate-400',
};

export function JsonNode({ k, value }: JsonNodeProps) {
  if (value !== null && typeof value === 'object') {
    const entries: [string | number, JsonValue][] = Array.isArray(value)
      ? value.map((entry, index): [number, JsonValue] => [index, entry])
      : Object.entries(value);
    return (
      <details className="ml-3" open>
        <summary className="cursor-pointer select-none">
          {k !== undefined && <span className="text-vestas-600">{k}: </span>}
          <span className="text-slate-500">{Array.isArray(value) ? `Array(${entries.length})` : `Object(${entries.length})`}</span>
        </summary>
        {entries.map(([childKey, childValue]) => (
          <JsonNode key={childKey} k={childKey} value={childValue} />
        ))}
      </details>
    );
  }
  const type = value === null ? 'null' : typeof value;
  const text = value === null ? 'null' : type === 'string' ? JSON.stringify(value) : String(value);
  return (
    <div className="ml-3">
      {k !== undefined && <span className="text-vestas-600">{k}: </span>}
      <span className={VALUE_TONE[type] ?? 'text-slate-700'}>{text}</span>
    </div>
  );
}
