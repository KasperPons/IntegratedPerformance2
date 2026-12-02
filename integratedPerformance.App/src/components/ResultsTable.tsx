import { useEffect, useMemo, useState } from 'react';
import { cellText, collator, compareValues } from '../lib/jsonUtils';
import { ScrollableTable } from './ScrollableTable';
import { BUTTON_NEUTRAL, BUTTON_SECONDARY, TABLE, TD, TH, rowClass } from '../lib/theme';
import type { JsonValue, Row } from '../types';

interface ResultsTableProps {
  rows: Row[];
  selectedRow: Row | null;
  expandableColumns?: string[];
  onRowSelect: (row: Row) => void;
  onVisibleCountChange: (count: number) => void;
}

function asObject(value: JsonValue | undefined): Record<string, JsonValue> | null {
  let parsed = value;
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed) as JsonValue;
    } catch {
      return null;
    }
  }
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
}

// metadata_tags.tags arrives as a JSON string; these groups are shown as one column per sub-attribute.
const FLATTENED_TAG_GROUPS = ['legacy_ids', 'migration_info', 'additional_attributes'];

function addNested(target: Record<string, JsonValue>, prefix: string, group: Record<string, JsonValue>) {
  for (const [key, value] of Object.entries(group)) {
    const nested = asObject(value);
    if (nested && Object.keys(nested).length) addNested(target, `${prefix}.${key}`, nested);
    else target[`${prefix}.${key}`] = value;
  }
}

function flattenTags(tags: Record<string, JsonValue>): Record<string, JsonValue> {
  const flattened: Record<string, JsonValue> = {};
  for (const [key, entry] of Object.entries(tags)) {
    const group = FLATTENED_TAG_GROUPS.includes(key) ? asObject(entry) : null;
    if (group) addNested(flattened, key, group);
    else flattened[key] = entry;
  }
  return flattened;
}

function asProperties(column: string, value: JsonValue | undefined): Record<string, JsonValue> {
  const properties = asObject(value) ?? {};
  if (column !== 'metadata_tags') return properties;

  const { tags, ...rest } = properties;
  const parsedTags = asObject(tags);
  if (!parsedTags) return properties;
  return { ...rest, ...flattenTags(parsedTags) };
}

const SORT_BUTTON = BUTTON_NEUTRAL;
const FILTER_SELECT = 'mt-1 h-7 w-full min-w-0 rounded border border-slate-300 bg-white px-1 text-xs font-normal text-slate-700';

export function ResultsTable({ rows, selectedRow, expandableColumns = [], onRowSelect, onVisibleCountChange }: ResultsTableProps) {
  const columns = useMemo(() => [...new Set(rows.flatMap((row) => Object.keys(row)))], [rows]);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ column: string | null; direction: 1 | -1 }>({ column: null, direction: 1 });
  const [expandedColumn, setExpandedColumn] = useState<string | null>(null);

  const visible = useMemo(() => {
    const filtered = rows.filter((row) => columns.every((column) => !(column in filters) || cellText(row[column]) === filters[column]));
    if (sort.column) {
      const sortColumn = sort.column;
      filtered.sort((left, right) => sort.direction * compareValues(left[sortColumn], right[sortColumn]));
    }
    return filtered;
  }, [rows, columns, filters, sort]);

  const propertyColumns = useMemo(
    () => (expandedColumn ? [...new Set(visible.flatMap((row) => Object.keys(asProperties(expandedColumn, row[expandedColumn]))))] : []),
    [visible, expandedColumn],
  );

  useEffect(() => {
    onVisibleCountChange(visible.length);
  }, [visible.length, onVisibleCountChange]);

  if (expandedColumn && columns.includes(expandedColumn)) {
    return (
      <>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
          <button type="button" className={BUTTON_SECONDARY} onClick={() => setExpandedColumn(null)}>
            Back to table
          </button>
          <span>{`Properties of ${expandedColumn}`}</span>
        </div>
        <ScrollableTable>
          <table className={TABLE}>
            <thead>
              <tr>
                {propertyColumns.map((property) => (
                  <th key={property} scope="col" className={TH}>
                    <span title={property}>{property}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((row, index) => {
                const properties = asProperties(expandedColumn, row[expandedColumn]);
                return (
                  <tr key={index} className={rowClass()}>
                    {propertyColumns.map((property) => {
                      const value = cellText(properties[property]);
                      return (
                        <td key={property} title={value} className={TD}>
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollableTable>
        {!propertyColumns.length && <div className="px-4 py-6 text-center text-xs text-slate-500">{`No properties in ${expandedColumn}.`}</div>}
      </>
    );
  }

  return (
    <>
      <ScrollableTable>
        <table className={TABLE}>
          <thead>
            <tr>
              {columns.map((column) => {
                const unique = [...new Set(rows.map((row) => cellText(row[column])))].sort((left, right) => collator.compare(left, right));
                return (
                  <th key={column} scope="col" className={TH}>
                    <div className="flex items-center justify-between gap-2">
                      <span title={column} className="truncate">{column}</span>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          className={SORT_BUTTON}
                          title={`Sort by ${column}`}
                          aria-label={`Sort by ${column}`}
                          onClick={() => setSort((current) => ({ column, direction: current.column === column && current.direction === 1 ? -1 : 1 }))}
                        >
                          {sort.column === column ? (sort.direction === 1 ? 'ASC' : 'DESC') : 'Sort'}
                        </button>
                        {expandableColumns.includes(column) && (
                          <button
                            type="button"
                            className={SORT_BUTTON}
                            title={`Show the properties of ${column}`}
                            aria-label={`Show the properties of ${column}`}
                            onClick={() => setExpandedColumn(column)}
                          >
                            Expand
                          </button>
                        )}
                      </div>
                    </div>
                    <select
                      className={FILTER_SELECT}
                      aria-label={`Filter ${column}`}
                      title={`Filter ${column}`}
                      value={filters[column] ?? '\u0000'}
                      onChange={(event) => {
                        const value = event.target.value;
                        setFilters((current) => {
                          if (value === '\u0000') {
                            const next = { ...current };
                            delete next[column];
                            return next;
                          }
                          return { ...current, [column]: value };
                        });
                      }}
                    >
                      <option value={'\u0000'}>All values</option>
                      {unique.map((value) => (
                        <option key={value} value={value}>
                          {value || '(empty)'}
                        </option>
                      ))}
                    </select>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr
                key={index}
                tabIndex={0}
                role="button"
                aria-label="Show row detail"
                className={rowClass({ clickable: true, selected: row === selectedRow })}
                onClick={() => onRowSelect(row)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onRowSelect(row);
                  }
                }}
              >
                {columns.map((column) => {
                  const value = cellText(row[column]);
                  return (
                    <td key={column} title={value} className={TD}>
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollableTable>
      {!visible.length && <div className="px-4 py-6 text-center text-xs text-slate-500">No rows match these filters.</div>}
    </>
  );
}
