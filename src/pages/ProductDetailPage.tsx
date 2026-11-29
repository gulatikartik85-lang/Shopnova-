import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ExternalLink,
  Heart,
  ShieldCheck,
  ShoppingBag,
  Star,
  TrendingDown,
  Volume2,
} from 'lucide-react';
import {
  allbuyApi,
  type AllbuyProduct,
  type AllbuyUser,
  type AppLang,
  calcDiscountPct,
  formatINR,
  type ProductReview,
} from '../lib/allbuyApi';
import { ProductCard } from '../components/ProductCard';

export function ProductDetailPage({
  productId,
  lang,
  user,
  wishlistIds,
  onToggleWishlist,
  onAddToBag,
  onOpenDetail,
  onOpenPlatformLink,
  onRequireSignIn,
  onAskAiSafety,
  onBack,
}: {
  productId: number;
  lang: AppLang;
  user: AllbuyUser | null;
  wishlistIds: number[];
  onToggleWishlist: (id: number) => void;
  onAddToBag: (p: AllbuyProduct) => void;
  onOpenDetail: (p: AllbuyProduct) => void;
  onOpenPlatformLink: (slug: string, name: string, url: string, productId?: number) => void;
  onRequireSignIn: () => void;
  onAskAiSafety: (p: AllbuyProduct) => void;
  onBack: () => void;
}): React.ReactElement {
  const [product, setProduct] = useState<AllbuyProduct | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [related, setRelated] = useState<AllbuyProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [alertTarget, setAlertTarget] = useState('');
  const [alertSaved, setAlertSaved] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await allbuyApi.fetchProductDetail(productId);
      setProduct(data.product);
      setReviews(data.reviews);
      setRelated(data.related);
      setAlertTarget(String(Math.max(100, Math.round(data.product.lowestPrice * 0.9))));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load product comparison.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [productId]);

  const speakProductSummary = () => {
    if (!product || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const msg = `${product.title}. Best price ${product.lowestPrice} rupees on ${product.cheapestStore}. ${product.description}`;
    const utter = new SpeechSynthesisUtterance(msg);
    utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 rounded-3xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="font-display font-bold text-xl text-slate-900">{error || 'Product not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="h-11 px-5 rounded-xl ab-accent-gradient text-white text-sm font-semibold"
        >
          Back to Discover
        </button>
      </div>
    );
  }

  const wishlisted = wishlistIds.includes(product.id);
  const discountPct = calcDiscountPct(product.lowestPrice, product.mrp);

  // Price History SVG Sparkline Coordinates
  const hist = product.priceHistory || [];
  const minH = hist.length ? Math.min(...hist.map((h) => h.lowest_price)) : 0;
  const maxH = hist.length ? Math.max(...hist.map((h) => h.lowest_price)) : 1;
  const spanH = Math.max(1, maxH - minH);
  const svgPoints = hist
    .map((pt, i) => {
      const x = hist.length === 1 ? 150 : (i / (hist.length - 1)) * 280 + 10;
      const y = 70 - ((pt.lowest_price - minH) / spanH) * 50;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-purple-700"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Universal Search</span>
      </button>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-36 space-y-4">
          <div className="aspect-square rounded-3xl overflow-hidden border border-slate-200 bg-white">
            <img
              src={product.imageUrl}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Recorded Price History Graph */}
          {hist.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingDown className="w-4 h-4 text-emerald-600" />
                  <span>Recorded Price History</span>
                </span>
                <span className="font-mono text-emerald-700">Low: {formatINR(minH)}</span>
              </div>
              <svg viewBox="0 0 300 85" className="w-full h-20">
                <polyline
                  fill="none"
                  stroke="#6D28D9"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={svgPoints}
                />
                {hist.map((pt, i) => {
                  const x = hist.length === 1 ? 150 : (i / (hist.length - 1)) * 280 + 10;
                  const y = 70 - ((pt.lowest_price - minH) / spanH) * 50;
                  return <circle key={i} cx={x} cy={y} r="4" fill="#2563EB" />;
                })}
              </svg>
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                {hist.map((h, i) => (
                  <span key={i}>
                    {h.recorded_label}: {formatINR(h.lowest_price)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-purple-700">
                {product.brand} · {product.category}
              </span>
              <button
                type="button"
                onClick={speakProductSummary}
                className="inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline"
              >
                <Volume2 className="w-4 h-4" />
                <span>Read Aloud</span>
              </button>
            </div>

            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 leading-tight">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {product.ratingAvg.toFixed(1)}
              </span>
              <span className="text-slate-500">({product.reviewCount} verified reviews)</span>
              <span className="font-semibold text-emerald-700">
                Best Price: {formatINR(product.lowestPrice)} on {product.cheapestStore}
                {discountPct > 0 ? ` (${discountPct}% off MRP)` : ''}
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

            {/* Plain-Language Specs */}
            {Object.keys(product.specs).length > 0 && (
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <dt className="text-[11px] text-slate-500">{k}</dt>
                    <dd className="text-xs font-semibold text-slate-900 mt-0.5">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onAddToBag(product)}
                className="h-11 px-5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-sm font-semibold inline-flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Save to Bag</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                className="h-11 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlisted ? 'fill-purple-600 text-purple-600' : 'text-slate-600'
                  }`}
                />
                <span>{wishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>
              <button
                type="button"
                onClick={() => onAskAiSafety(product)}
                className="h-11 px-4 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 text-sm font-semibold inline-flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>AI Seller &amp; Spec Check</span>
              </button>
            </div>
          </div>

          {/* Multi-Platform Price Comparison Table */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-slate-900">
                Multi-Store Price Comparison ({product.offers.length} Stores)
              </h2>
              <span className="text-xs font-medium text-emerald-700">Sorted Cheapest First</span>
            </div>

            <div className="space-y-3">
              {product.offers.map((offer, idx) => (
                <div
                  key={offer.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    idx === 0 ? 'border-emerald-300 bg-emerald-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-base text-slate-900">
                        {offer.platformName}
                      </span>
                      {idx === 0 && (
                        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                          Cheapest Option
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600">
                      Seller: {offer.sellerName} · Delivery:{' '}
                      {offer.deliveryCharge === 0
                        ? `Free (${offer.deliveryEta})`
                        : `${formatINR(offer.deliveryCharge)} (${offer.deliveryEta})`}
                    </div>
                    {offer.offerNote && (
                      <div className="text-xs font-medium text-purple-700">{offer.offerNote}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="font-mono font-bold text-lg text-slate-900 tabular-nums">
                        {formatINR(offer.price)}
                      </div>
                      {offer.mrp > offer.price && (
                        <div className="font-mono text-xs text-slate-400 line-through tabular-nums">
                          {formatINR(offer.mrp)}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPlatformLink(
                          offer.platformSlug,
                          offer.platformName,
                          offer.affiliateUrl,
                          product.id
                        )
                      }
                      className="h-10 px-4 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>Visit Store</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Price Drop Alert Subscription */}
          <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-purple-700" />
              <span>Notify Me on Price Drop</span>
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!user) {
                  onRequireSignIn();
                  return;
                }
                await allbuyApi.createPriceAlert(product.id, Number(alertTarget));
                setAlertSaved(`Price alert active at ₹${Number(alertTarget).toLocaleString('en-IN')}.`);
              }}
              className="flex flex-wrap items-center gap-2.5"
            >
              <input
                type="number"
                required
                min={1}
                value={alertTarget}
                onChange={(e) => setAlertTarget(e.target.value)}
                className="w-36 h-10 px-3 rounded-xl border border-slate-200 font-mono text-sm"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                {user ? 'Set Price Alert' : 'Sign In for Alerts'}
              </button>
              {alertSaved && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{alertSaved}</span>
                </span>
              )}
            </form>
          </section>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900">Share Your Review</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!user) {
                onRequireSignIn();
                return;
              }
              await allbuyApi.submitReview(product.id, reviewRating, reviewComment);
              setReviewComment('');
              setReviewMsg('Review posted!');
              await loadDetail();
            }}
            className="space-y-3"
          >
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setReviewRating(num)}
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center ${
                    num <= reviewRating ? 'border-amber-300 bg-amber-50' : 'border-slate-200'
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      num <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Write your experience with price, seller, and delivery..."
              className="w-full p-3 rounded-xl border border-slate-200 text-sm"
            />
            {reviewMsg && <p className="text-xs font-semibold text-emerald-700">{reviewMsg}</p>}
            <button
              type="submit"
              className="h-10 px-5 rounded-xl ab-accent-gradient text-white text-xs font-semibold"
            >
              {user ? 'Post Review' : 'Sign In to Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900">
            Shopper Reviews ({reviews.length})
          </h2>
          {reviews.map((rev) => (
            <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">{rev.author_name}</span>
                <span className="font-mono font-bold text-amber-600">{rev.rating}.0 ★</span>
              </div>
              <p className="text-sm text-slate-600">{rev.comment}</p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display font-bold text-xl text-slate-900">Similar Products</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                lang={lang}
                wishlisted={wishlistIds.includes(p.id)}
                compared={false}
                onToggleWishlist={onToggleWishlist}
                onToggleCompare={() => undefined}
                onAddToBag={onAddToBag}
                onOpenDetail={onOpenDetail}
                onBuyDirect={(item) =>
                  onOpenPlatformLink('amazon', item.cheapestStore, item.cheapestUrl, item.id)
                }
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
