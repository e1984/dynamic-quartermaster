import { useState } from 'react';
import { notifyError, send } from '../obr/commands';
import { formatCp } from '../pricing';

export function Price({ cp, modifier, loading }: { cp: number | null; modifier: number; loading: boolean }) {
  if (cp === null) return <span className="text-xs text-pewter">{loading ? '…' : 'Ask the GM'}</span>;
  return (
    <span className="price whitespace-nowrap">
      {modifier !== 0 && (
        <span className={`mr-1.5 text-[11px] ${modifier < 0 ? 'text-sage-light' : 'text-crimson-light'}`}>
          {modifier < 0 ? '−' : '+'}{Math.abs(modifier)}%
        </span>
      )}
      {formatCp(cp)}
    </span>
  );
}

export function BuyButton({ itemKey, name, cp, stock }: { itemKey: string; name: string; cp: number | null; stock: number }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-brass !py-1"
      aria-label={`Purchase ${name}`}
      disabled={busy || cp === null || stock === 0}
      onClick={async () => {
        setBusy(true);
        await send({ type: 'buy', key: itemKey, expectedCp: cp! }).catch(notifyError);
        setBusy(false);
      }}
    >
      {busy ? 'Paying…' : 'Purchase'}
    </button>
  );
}
