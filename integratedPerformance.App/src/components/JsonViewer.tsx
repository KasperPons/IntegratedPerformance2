import { Code2 } from 'lucide-react';
import { JsonNode } from './JsonNode';
import { Modal } from './ui';
import { BUTTON_SECONDARY } from '../lib/theme';
import type { JsonValue } from '../types';

export function JsonViewerButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={BUTTON_SECONDARY} onClick={onClick}>
      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
      Full response
    </button>
  );
}

export function JsonViewerDialog({ data, onClose }: { data: JsonValue; onClose: () => void }) {
  return (
    <Modal label="Full response JSON viewer" title="Full response" onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed">
        <JsonNode value={data} />
      </div>
    </Modal>
  );
}
