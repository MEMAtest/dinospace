import { useCallback, useEffect, useRef, useState } from 'react';
import { drainPendingGermanChapterRewards, markGermanChapterRewardClaimed, readGermanChapterProgress } from '../../../data/germanChapterProgress.js';
import { rewardClaimToken } from '../../../data/playerRewards.js';

// A finished chapter is saved as a receipt and its badge paid once.
export default function useGarageRewards({ playerId, onCelebrate }) {
  const [progress, setProgress] = useState(() => readGermanChapterProgress(playerId));
  const [claimError, setClaimError] = useState(false);
  const claimed = useRef(new Set());

  const refresh = useCallback(() => {
    const next = readGermanChapterProgress(playerId);
    setProgress(next);
    return next;
  }, [playerId]);

  const claim = useCallback(async (receipt, quiet = true) => {
    if (!receipt || claimed.current.has(receipt.transactionId)) return true;
    const token = rewardClaimToken('german', receipt.transactionId);
    try {
      const result = await onCelebrate?.(quiet ? 'German chapter saved.' : 'Chapter complete!', 4, 0, 'german', { quiet, rewardToken: token });
      if (result?.persisted !== true || !markGermanChapterRewardClaimed(playerId, receipt.transactionId).ok) { setClaimError(true); return false; }
      claimed.current.add(receipt.transactionId);
      setClaimError(false);
      refresh();
      return true;
    } catch { setClaimError(true); return false; }
  }, [onCelebrate, playerId, refresh]);

  const drain = useCallback(async () => {
    const current = refresh();
    if (!current.ok) return;
    const result = await drainPendingGermanChapterRewards(current.storedProgress, (receipt) => claim(receipt, true));
    setClaimError(!result.ok);
  }, [claim, refresh]);

  useEffect(() => {
    const timer = setTimeout(() => { void drain(); }, 0);
    return () => clearTimeout(timer);
  }, [drain]);

  return { progress, claimError, claim, refresh, drain };
}
