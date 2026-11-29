import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Play, Sparkles, X } from 'lucide-react';
import { allbuyApi } from '../lib/allbuyApi';

const ADMOB_BANNER_UNIT =
  import.meta.env.VITE_ADMOB_BANNER_ID || 'ca-app-pub-3940256099942544/6300978111';
const ADMOB_REWARDED_UNIT =
  import.meta.env.VITE_ADMOB_REWARDED_ID || 'ca-app-pub-3940256099942544/5224354917';

export function AdMobBannerSlot({
  placementId = 'allbuy_home_banner',
  onOpenRewarded,
}: {
  placementId?: string;
  onOpenRewarded: () => void;
}): React.ReactElement {
  useEffect(() => {
    allbuyApi.recordAdEvent(placementId, 'impression').catch(() => undefined);
  }, [placementId]);

  return (
    <section
      aria-label="Sponsored Google AdMob placement"
      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Sponsored · Google AdMob ({ADMOB_BANNER_UNIT.slice(-10)})
        </div>
        <h3 className="font-display font-bold text-slate-900 text-base">
          Transparent Partner Spotlight — Earn +50 ALLBUY Points
        </h3>
        <p className="text-xs text-slate-600">
          Optional 5-second partner preview with zero forced ads. Points track inside your ALLBUY
          profile.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          allbuyApi.recordAdEvent(placementId, 'click').catch(() => undefined);
          onOpenRewarded();
        }}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 px-4 py-2.5 text-sm font-semibold transition-colors shrink-0 min-h-[44px]"
      >
        <Play className="w-4 h-4 fill-purple-700" />
        <span>Watch Partner Ad (+50 pts)</span>
      </button>
    </section>
  );
}

export function RewardedVideoModal({
  open,
  onClose,
  onRewardClaimed,
  isSignedIn,
}: {
  open: boolean;
  onClose: () => void;
  onRewardClaimed: () => void;
  isSignedIn: boolean;
}): React.ReactElement | null {
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [claimed, setClaimed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setSecondsLeft(5);
      setClaimed(false);
      setSubmitting(false);
      return;
    }
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft]);

  if (!open) return null;

  const handleClaim = async () => {
    if (secondsLeft > 0 || submitting) return;
    setSubmitting(true);
    try {
      await allbuyApi.recordAdEvent('rewarded_modal', 'rewarded_complete');
      setClaimed(true);
      onRewardClaimed();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <div className="text-xs font-semibold text-slate-500">
            Google AdMob · {ADMOB_REWARDED_UNIT.slice(-10)}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-center">
          {!claimed ? (
            <>
              <div className="rounded-xl ab-accent-gradient text-white p-6 mb-5">
                <Sparkles className="w-8 h-8 mx-auto mb-2 text-purple-100" />
                <div className="font-display font-bold text-lg">
                  ALLBUY Verified Store Partners
                </div>
                <p className="text-xs text-purple-100 mt-1">
                  Compare authorized listings across Amazon, Flipkart, Croma, and Myntra before
                  buying.
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-mono">
                  {secondsLeft > 0 ? `Unlocks in ${secondsLeft}s` : 'Ready to claim'}
                </div>
              </div>

              {!isSignedIn && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mb-4">
                  Sign in to credit +50 points to your ALLBUY account.
                </p>
              )}

              <button
                type="button"
                disabled={secondsLeft > 0 || submitting}
                onClick={handleClaim}
                className="w-full h-11 rounded-xl ab-accent-gradient text-white font-semibold text-sm disabled:opacity-45"
              >
                {secondsLeft > 0 ? `Please wait (${secondsLeft}s)...` : 'Claim +50 Points'}
              </button>
            </>
          ) : (
            <div className="py-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
              <h3 className="font-display font-bold text-lg text-slate-900">Reward Recorded</h3>
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-lg">
                <Award className="w-4 h-4" />
                <span>{isSignedIn ? '+50 Reward Points Credited' : 'Partner spotlight completed'}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full h-11 rounded-xl bg-slate-900 text-white font-semibold text-sm"
              >
                Continue Comparing
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
