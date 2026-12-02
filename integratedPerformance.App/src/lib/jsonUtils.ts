import type { JsonValue } from '../types';

export const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function cellText(value: JsonValue): string {
  if (value == null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function compareValues(left: JsonValue, right: JsonValue): number {
  if (left == null) return right == null ? 0 : 1;
  if (right == null) return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return collator.compare(cellText(left), cellText(right));
}

export function findRows(data: JsonValue): JsonValue[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key of ['results', 'items', 'data', 'power_curves', 'thrust_curves', 'noise_curves', 'load_models', 'parts']) {
      const candidate = data[key];
      if (Array.isArray(candidate)) return candidate;
    }
    const firstArray = Object.values(data).find(Array.isArray);
    if (firstArray) return firstArray;
    const nested = data.data;
    if (nested && typeof nested === 'object') {
      const nestedArray = Object.values(nested).find(Array.isArray);
      if (nestedArray) return nestedArray;
    }
  }
  return [data];
}
