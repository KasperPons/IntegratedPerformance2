// Shared Tailwind class strings; the palette is in index.css and the shared dialog in components/ui.tsx.

// Report tables (Lightning data tables): grey header, hairline rows, colour only for hover (slate-100) and selection (vestas-50).
export const TABLE = 'w-full border-collapse border border-slate-200 bg-white text-xs text-slate-700';
export const TH = 'border-b border-slate-200 bg-slate-50 px-3 py-2 text-left align-top font-semibold text-slate-600';
export const TD = 'max-w-xs truncate px-3 py-1.5';

export function rowClass({ clickable = false, selected = false }: { clickable?: boolean; selected?: boolean } = {}): string {
  return `border-b border-slate-200 transition-colors ${selected ? 'bg-vestas-50' : 'hover:bg-slate-100'}${clickable ? ' cursor-pointer' : ''}`;
}

// Fields: border colour, radius and focus look come from the base layer in index.css.
export const inputClass = 'h-9 min-w-0 rounded-md border bg-white px-3 text-sm text-slate-900 disabled:opacity-60';
export const labelClass = 'flex flex-col gap-1 text-xs text-slate-600';

export const SECTION_LABEL = 'text-xs font-semibold uppercase tracking-wide text-slate-500';

// Lightning cards: a white card on the grey page and its header bar.
export const CARD = 'flex flex-col rounded-lg border border-slate-200 bg-white';
export const CARD_HEADER = 'flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-slate-200 px-4 py-3';

// Pill buttons.
const PILL = 'inline-flex items-center rounded-full font-bold';
const OUTLINED = `${PILL} border border-slate-300 bg-white`;
export const BUTTON_SECONDARY = `${OUTLINED} gap-1.5 px-3 py-1 text-xs text-vestas-600 hover:bg-slate-100 disabled:opacity-50`;
export const BUTTON_NEUTRAL = `${OUTLINED} gap-1 px-2.5 py-0.5 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50`;
export const primaryButtonClass = `${PILL} h-8 justify-center gap-2 bg-vestas-600 px-4 text-sm text-white hover:bg-vestas-800 disabled:cursor-wait disabled:opacity-60`;

// Status pills: BADGE plus one tone.
export const BADGE = 'inline-flex shrink-0 items-center justify-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none';
export const BADGE_TONE = {
  neutral: 'border-slate-300 bg-white text-slate-600',
  info: 'border-vestas-200 bg-vestas-50 text-vestas-600',
  success: 'border-emerald-300 bg-emerald-100 text-emerald-700',
  warning: 'border-amber-300 bg-amber-100 text-amber-700',
  danger: 'border-red-300 bg-red-100 text-red-700',
};
export type BadgeTone = keyof typeof BADGE_TONE;
