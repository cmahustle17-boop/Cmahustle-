import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createDefaultGrowthState,
  deriveReferralCode,
  evaluateGrowthBadges,
  GROWTH_HUB_STORAGE_KEY,
  isExemptionPlaybookUnlocked,
  normalizeGrowthState,
  parseIncomingReferralCode,
  type GrowthState,
} from '../utils/growthAndBadges';

function readStoredGrowthState(): GrowthState {
  if (typeof window === 'undefined') {
    return createDefaultGrowthState();
  }
  try {
    const raw = window.localStorage.getItem(GROWTH_HUB_STORAGE_KEY);
    if (!raw) {
      return createDefaultGrowthState();
    }
    return normalizeGrowthState(JSON.parse(raw));
  } catch {
    return createDefaultGrowthState();
  }
}

export interface UseGrowthHubInput {
  studentName: string;
  userId?: string | null;
  quizzesCompleted: number;
  bestScorePct: number;
  cardsRevised: number;
}

export function useGrowthHub({
  studentName,
  userId,
  quizzesCompleted,
  bestScorePct,
  cardsRevised,
}: UseGrowthHubInput) {
  const [growth, setGrowth] = useState<GrowthState>(() => readStoredGrowthState());

  // Capture ?ref=CMA-... once if opened via a peer's referral link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const incoming = parseIncomingReferralCode(window.location.search, window.location.hash);
    if (incoming) {
      setGrowth((prev) => {
        if (prev.invitedByCode === incoming) return prev;
        return {
          ...prev,
          invitedByCode: incoming,
        };
      });
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(GROWTH_HUB_STORAGE_KEY, JSON.stringify(growth));
    } catch {
      // Ignore storage quota errors
    }
  }, [growth]);

  const referralCode = useMemo(
    () => deriveReferralCode(userId || studentName || 'CMAHUSTLE'),
    [userId, studentName],
  );

  const badges = useMemo(
    () =>
      evaluateGrowthBadges({
        quizzesCompleted,
        bestScorePct,
        cardsRevised,
        sharesCount: growth.sharesCount,
        downloadsCount: growth.downloadsCount,
      }),
    [quizzesCompleted, bestScorePct, cardsRevised, growth.sharesCount, growth.downloadsCount],
  );

  const exemptionUnlocked = useMemo(
    () => isExemptionPlaybookUnlocked(growth, quizzesCompleted),
    [growth, quizzesCompleted],
  );

  const recordShare = useCallback(() => {
    setGrowth((prev) => ({
      ...prev,
      sharesCount: prev.sharesCount + 1,
    }));
  }, []);

  const recordDownload = useCallback(() => {
    setGrowth((prev) => ({
      ...prev,
      downloadsCount: prev.downloadsCount + 1,
    }));
  }, []);

  const toggleInterestedPack = useCallback((packId: string) => {
    setGrowth((prev) => {
      const exists = prev.interestedPackIds.includes(packId);
      return {
        ...prev,
        interestedPackIds: exists
          ? prev.interestedPackIds.filter((id) => id !== packId)
          : [...prev.interestedPackIds, packId],
      };
    });
  }, []);

  return {
    growth,
    referralCode,
    badges,
    exemptionUnlocked,
    recordShare,
    recordDownload,
    toggleInterestedPack,
  };
}
