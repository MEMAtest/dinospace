import { RefreshCw } from 'lucide-react';
import { useState } from 'react';

export default function Refresh() {
  const [busy, setBusy] = useState(false);
  async function refresh() {
    if (busy) return;
    setBusy(true);
    try {
      const update = async () => {
        const registration = await navigator.serviceWorker?.getRegistration();
        if (!registration) return;
        await registration.update();
        const worker = registration.installing || registration.waiting;
        if (worker && !['activated', 'redundant'].includes(worker.state)) {
          await new Promise((resolve) =>
            worker.addEventListener('statechange', () => {
              if (['activated', 'redundant'].includes(worker.state)) resolve();
            }),
          );
        }
      };
      await Promise.race([update(), new Promise((resolve) => setTimeout(resolve, 4000))]);
    } catch {
      /* The installed app can still reload while offline. */
    }
    window.location.reload();
  }
  return (
    <button
      type="button"
      className="refresh-kids"
      title="Refresh"
      aria-label="Refresh"
      disabled={busy}
      onClick={refresh}
    >
      <RefreshCw aria-hidden="true" size={22} strokeWidth={2.8} />
    </button>
  );
}
