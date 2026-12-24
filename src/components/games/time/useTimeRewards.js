import { useCallback, useRef, useState } from 'react';
import { TIME_CHAPTERS } from '../../../data/timeLineAdventure.js';
import { getPendingTimeLineRewardReceiptsStrict, markTimeLineRewardReceiptClaimedStrict } from '../../../data/timeLineProgress.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';

// Stars for a finished day are saved as a receipt first and paid once. A
// reload or a full tablet never loses them and never pays twice.
export default function useTimeRewards({ playerId, onCelebrate, onProgress }) {
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(null);
  const claims = useRef(new Map());
  const draining = useRef(null);
  const paid = useRef(new Set());

  const claim = useCallback(async (receipt) => {
    if (!receipt?.id || !Number.isInteger(receipt.rewardDelta) || receipt.rewardDelta <= 0 || receipt.claimed) return true;
    const claimId = `${playerId || 'amari'}:${receipt.id}`;
    if (paid.current.has(claimId)) return true;
    const existing = claims.current.get(claimId);
    if (existing) return existing;
    const operation = Promise.resolve().then(async () => {
      setPending(receipt);
      let parent;
      try {
        parent = await onCelebrate(`${TIME_CHAPTERS.find(({ id }) => id === receipt.chapterId)?.title || 'Time Teller'} complete!`, receipt.rewardDelta * 4, 0, 'timeteller', { quiet: true, rewardToken: rewardClaimToken('timeteller', receipt.id) });
      } catch { parent = null; }
      if (parent?.persisted !== true) { setFailed(true); return false; }
      const marked = markTimeLineRewardReceiptClaimedStrict('timeteller', playerId, receipt.id);
      if (!marked.ok) { setFailed(true); return false; }
      paid.current.add(claimId);
      onProgress({ ok: true, progress: marked.progress });
      setPending(null);
      setFailed(false);
      return true;
    });
    claims.current.set(claimId, operation);
    try { return await operation; }
    finally { if (claims.current.get(claimId) === operation) claims.current.delete(claimId); }
  }, [onCelebrate, onProgress, playerId]);

  const drain = useCallback(async () => {
    if (draining.current) return draining.current;
    const operation = (async () => {
      setBusy(true);
      setFailed(false);
      const loaded = getPendingTimeLineRewardReceiptsStrict('timeteller', playerId);
      if (!loaded.ok) { onProgress(loaded); setFailed(true); return false; }
      onProgress(loaded);
      let missed = false;
      for (const receipt of loaded.receipts) if (!await claim(receipt)) missed = true;
      if (missed) { setFailed(true); return false; }
      setPending(null);
      return true;
    })();
    draining.current = operation;
    try { return await operation; }
    finally { if (draining.current === operation) draining.current = null; setBusy(false); }
  }, [claim, onProgress, playerId]);

  return { busy, failed, pending, drain };
}
