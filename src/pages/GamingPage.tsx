import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Gamepad2,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import {
  type AllbuyProduct,
  type AppLang,
  formatINR,
  type PlatformSource,
} from '../lib/allbuyApi';

interface MemoryCard {
  uid: number;
  pairId: string;
  label: string;
  emoji: string;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_PAIRS = [
  { pairId: 'ps5', label: 'PS5 Slim', emoji: '🎮' },
  { pairId: 'kb', label: 'RGB Keys', emoji: '⌨️' },
  { pairId: 'headset', label: 'Audio Pro', emoji: '🎧' },
  { pairId: 'phone', label: 'Flagship', emoji: '📱' },
  { pairId: 'laptop', label: 'Ultrabook', emoji: '💻' },
  { pairId: 'deal', label: 'Best Deal', emoji: '⚡' },
];

function createDeck(): MemoryCard[] {
  const raw = [...MEMORY_PAIRS, ...MEMORY_PAIRS].map((item, idx) => ({
    ...item,
    uid: idx,
    flipped: false,
    matched: false,
  }));
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw;
}

export function GamingPage({
  lang,
  products,
  platforms,
  wishlistIds,
  compareList,
  onToggleWishlist,
  onToggleCompare,
  onAddToBag,
  onOpenDetail,
  onBuyDirect,
  onOpenPlatformLink,
  onBackAll,
}: {
  lang: AppLang;
  products: AllbuyProduct[];
  platforms: PlatformSource[];
  wishlistIds: number[];
  compareList: AllbuyProduct[];
  onToggleWishlist: (id: number) => void;
  onToggleCompare: (p: AllbuyProduct) => void;
  onAddToBag: (p: AllbuyProduct) => void;
  onOpenDetail: (p: AllbuyProduct) => void;
  onBuyDirect: (p: AllbuyProduct) => void;
  onOpenPlatformLink: (slug: string, name: string, url: string) => void;
  onBackAll: () => void;
}): React.ReactElement {
  const [activeGame, setActiveGame] = useState<'memory' | 'quiz'>('memory');

  // Memory Match State
  const [deck, setDeck] = useState<MemoryCard[]>(() => createDeck());
  const [selectedUids, setSelectedUids] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [lockBoard, setLockBoard] = useState(false);

  // Price Comparison Quiz State
  const quizItems = useMemo(
    () => products.filter((p) => p.offers.length >= 2).slice(0, 6),
    [products]
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizPickedStore, setQuizPickedStore] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  const gamingProducts = useMemo(() => {
    return products.filter((p) => {
      const text = `${p.title} ${p.category} ${p.description}`.toLowerCase();
      return (
        p.sku.startsWith('AB-GAM') ||
        p.category === 'Toys & Games' ||
        text.includes('gaming') ||
        text.includes('playstation') ||
        text.includes('macbook') ||
        text.includes('headphone')
      );
    });
  }, [products]);

  const matchedCount = deck.filter((c) => c.matched).length;
  const memoryComplete = matchedCount === deck.length;

  const handleFlipCard = (uid: number) => {
    if (lockBoard) return;
    const card = deck.find((c) => c.uid === uid);
    if (!card || card.flipped || card.matched) return;

    const nextDeck = deck.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    setDeck(nextDeck);
    const nextSel = [...selectedUids, uid];
    setSelectedUids(nextSel);

    if (nextSel.length === 2) {
      setMoves((m) => m + 1);
      setLockBoard(true);
      const [firstUid, secondUid] = nextSel;
      const c1 = nextDeck.find((c) => c.uid === firstUid);
      const c2 = nextDeck.find((c) => c.uid === secondUid);
      if (c1 && c2 && c1.pairId === c2.pairId) {
        setTimeout(() => {
          setDeck((prev) =>
            prev.map((c) =>
              c.uid === firstUid || c.uid === secondUid ? { ...c, matched: true } : c
            )
          );
          setSelectedUids([]);
          setLockBoard(false);
        }, 250);
      } else {
        setTimeout(() => {
          setDeck((prev) =>
            prev.map((c) =>
              c.uid === firstUid || c.uid === secondUid ? { ...c, flipped: false } : c
            )
          );
          setSelectedUids([]);
          setLockBoard(false);
        }, 650);
      }
    }
  };

  const resetMemory = () => {
    setDeck(createDeck());
    setSelectedUids([]);
    setMoves(0);
    setLockBoard(false);
  };

  const currentQuizProduct = quizItems[quizIndex % Math.max(1, quizItems.length)];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      {/* Header & Navigation Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackAll}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Products Together</span>
        </button>

        <div className="text-xs text-slate-500">
          Dedicated Page · Gaming Gear + Play Zone
        </div>
      </div>

      {/* Hero Banner */}
      <section className="rounded-3xl ab-accent-gradient text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-100">
            <Gamepad2 className="w-4 h-4" />
            <span>ALLBUY Gaming Zone &amp; Gear</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-4xl tracking-tight">
            All Gaming Consoles, Gear &amp; Mini-Games Together
          </h1>
          <p className="text-sm text-purple-50 leading-relaxed">
            Compare PlayStation 5, mechanical RGB keyboards, surround headsets, and STEM games
            across top Indian stores, or play quick deal games below.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {platforms.slice(0, 4).map((plat) => (
            <button
              key={plat.slug}
              type="button"
              onClick={() =>
                onOpenPlatformLink(
                  plat.slug,
                  plat.name,
                  `https://www.${plat.domain}`
                )
              }
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>{plat.name} Gaming</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          ))}
        </div>
      </section>

      {/* All Gaming Products Together */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-slate-900">
            All Gaming Gear &amp; Consoles Together ({gamingProducts.length})
          </h2>
          <span className="text-xs font-medium text-blue-700">
            Cheapest verified prices highlighted
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {gamingProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              wishlisted={wishlistIds.includes(product.id)}
              compared={compareList.some((c) => c.id === product.id)}
              onToggleWishlist={onToggleWishlist}
              onToggleCompare={onToggleCompare}
              onAddToBag={onAddToBag}
              onOpenDetail={onOpenDetail}
              onBuyDirect={onBuyDirect}
            />
          ))}
        </div>
      </section>

      {/* Interactive Fun Zone (2 Mini-Games) */}
      <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                ALLBUY Play Zone (Interactive Mini-Games)
              </h2>
              <p className="text-xs text-slate-500">
                Play Deal Memory Match or test your cheapest-store instincts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveGame('memory')}
              className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors ${
                activeGame === 'memory'
                  ? 'ab-accent-gradient text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Deal Memory Match
            </button>
            <button
              type="button"
              onClick={() => setActiveGame('quiz')}
              className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors ${
                activeGame === 'quiz'
                  ? 'ab-accent-gradient text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Cheapest Store Quiz
            </button>
          </div>
        </div>

        {activeGame === 'memory' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600 font-medium">
                Moves: <strong className="font-mono text-slate-900">{moves}</strong> · Matched:{' '}
                <strong className="font-mono text-purple-700">
                  {matchedCount / 2} / {MEMORY_PAIRS.length}
                </strong>
              </div>
              <button
                type="button"
                onClick={resetMemory}
                className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Game</span>
              </button>
            </div>

            {memoryComplete && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  Awesome! You matched all {MEMORY_PAIRS.length} pairs in {moves} moves!
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {deck.map((card) => {
                const open = card.flipped || card.matched;
                return (
                  <button
                    key={card.uid}
                    type="button"
                    onClick={() => handleFlipCard(card.uid)}
                    className={`aspect-square rounded-2xl border p-2 flex flex-col items-center justify-center transition-all ${
                      card.matched
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : open
                          ? 'bg-purple-50 border-purple-400 text-purple-900'
                          : 'bg-slate-50 hover:bg-purple-50/50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {open ? (
                      <>
                        <span className="text-2xl sm:text-3xl">{card.emoji}</span>
                        <span className="text-[11px] font-semibold mt-1">{card.label}</span>
                      </>
                    ) : (
                      <Sparkles className="w-5 h-5 text-purple-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          currentQuizProduct && (
            <div className="max-w-2xl space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Question {(quizIndex % quizItems.length) + 1} of {quizItems.length}
                </span>
                <span>
                  Correct Picks: <strong className="font-mono text-purple-700">{quizScore}</strong>
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                <img
                  src={currentQuizProduct.imageUrl}
                  alt={currentQuizProduct.title}
                  className="w-16 h-16 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                />
                <div>
                  <div className="text-xs font-semibold text-purple-700">
                    {currentQuizProduct.category}
                  </div>
                  <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                    Which store currently offers the cheapest price for {currentQuizProduct.title}?
                  </h3>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {currentQuizProduct.offers.map((off) => {
                  const isCheapest = off.platformName === currentQuizProduct.cheapestStore;
                  const picked = quizPickedStore === off.platformName;
                  return (
                    <button
                      key={off.id}
                      type="button"
                      disabled={Boolean(quizPickedStore)}
                      onClick={() => {
                        setQuizPickedStore(off.platformName);
                        if (isCheapest) setQuizScore((s) => s + 1);
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between ${
                        quizPickedStore
                          ? isCheapest
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : picked
                              ? 'bg-rose-50 border-rose-300 text-rose-900'
                              : 'bg-white border-slate-200 text-slate-500'
                          : 'bg-white border-slate-200 hover:border-purple-400 text-slate-900'
                      }`}
                    >
                      <span className="text-xs font-semibold">{off.platformName}</span>
                      {quizPickedStore && (
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {formatINR(off.price)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {quizPickedStore && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-semibold text-blue-800">
                    Cheapest store is {currentQuizProduct.cheapestStore} at{' '}
                    {formatINR(currentQuizProduct.lowestPrice)}!
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(currentQuizProduct)}
                      className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Product
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuizPickedStore(null);
                        setQuizIndex((i) => i + 1);
                      }}
                      className="h-9 px-4 rounded-xl ab-accent-gradient text-white text-xs font-semibold"
                    >
                      Next Product
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </section>
    </div>
  );
}
