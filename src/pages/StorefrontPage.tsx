import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Gamepad2,
  GraduationCap,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { AdMobBannerSlot } from '../components/AdMobWidgets';
import {
  type AllbuyProduct,
  type AppLang,
  formatINR,
  type ImageSearchResult,
  type PlatformSource,
  type UniversalSearchResult,
} from '../lib/allbuyApi';
import { UI_COPY } from '../lib/i18n';

export function StorefrontPage({
  lang,
  categories,
  platforms,
  products,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  universalResult,
  imageResult,
  searchingWeb,
  onlyWishlist = false,
  onlyCompare = false,
  wishlistIds,
  compareList,
  recentlyViewed,
  onToggleWishlist,
  onToggleCompare,
  onAddToBag,
  onOpenDetail,
  onBuyDirect,
  onOpenPlatformLink,
  onOpenRewardedAd,
  onOpenAiAssistant,
  onOpenCategoryPage,
  onOpenGamingPage,
  onOpenBrandPage,
  onOpenBrandsDirectory,
}: {
  lang: AppLang;
  categories: string[];
  platforms: PlatformSource[];
  products: AllbuyProduct[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  universalResult: UniversalSearchResult | null;
  imageResult: ImageSearchResult | null;
  searchingWeb: boolean;
  onlyWishlist?: boolean;
  onlyCompare?: boolean;
  wishlistIds: number[];
  compareList: AllbuyProduct[];
  recentlyViewed: AllbuyProduct[];
  onToggleWishlist: (id: number) => void;
  onToggleCompare: (p: AllbuyProduct) => void;
  onAddToBag: (p: AllbuyProduct) => void;
  onOpenDetail: (p: AllbuyProduct) => void;
  onBuyDirect: (p: AllbuyProduct) => void;
  onOpenPlatformLink: (slug: string, name: string, url: string) => void;
  onOpenRewardedAd: () => void;
  onOpenAiAssistant: (mode?: 'assistant' | 'compare' | 'safety') => void;
  onOpenCategoryPage: (cat: string) => void;
  onOpenGamingPage: () => void;
  onOpenBrandPage: (brand: string) => void;
  onOpenBrandsDirectory: () => void;
}): React.ReactElement {
  const copy = UI_COPY[lang];
  const [quickFilter, setQuickFilter] = useState<'all' | 'trending' | 'deals' | 'student'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');
  const [maxPrice, setMaxPrice] = useState<number>(10000000);
  const [showAllCats, setShowAllCats] = useState(true);

  const visibleCategories = showAllCats ? ['All', ...categories] : ['All', ...categories.slice(0, 8)];

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (onlyWishlist && !wishlistIds.includes(p.id)) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (quickFilter === 'trending' && !p.isTrending) return false;
      if (quickFilter === 'deals' && !p.isBestDeal) return false;
      if (quickFilter === 'student' && p.lowestPrice > 1500) return false;
      if (p.lowestPrice > maxPrice) return false;
      if (q) {
        const hay = `${p.title} ${p.brand} ${p.category} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.lowestPrice - b.lowestPrice);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.lowestPrice - a.lowestPrice);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.ratingAvg - a.ratingAvg);
    return list;
  }, [products, onlyWishlist, wishlistIds, selectedCategory, quickFilter, maxPrice, searchQuery, sortBy]);

  // Side-by-side comparison mode view
  if (onlyCompare) {
    const itemsToShow = compareList.length >= 2 ? compareList : products;
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
              All Products Store &amp; Price Comparison ({itemsToShow.length})
            </h1>
            <p className="text-sm text-slate-600">
              {compareList.length > 0
                ? 'Comparing your selected items across prices, specs, and cheapest stores.'
                : 'Tap the scale button on any product card to customize comparison — showing top items below.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAiAssistant('compare')}
            className="h-10 px-4 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>Ask AI to Compare</span>
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {itemsToShow.map((p) => (
            <div key={p.id} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={p.imageUrl}
                  alt={p.title}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-cover bg-slate-50 border border-slate-100"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-purple-700">{p.brand}</div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(p)}
                    className="font-display font-bold text-base text-slate-900 text-left hover:text-purple-700 line-clamp-2"
                  >
                    {p.title}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-900">
                  Cheapest: {p.cheapestStore}
                </span>
                <span className="font-mono font-bold text-base text-blue-900 tabular-nums">
                  {formatINR(p.lowestPrice)}
                </span>
              </div>

              <dl className="divide-y divide-slate-100 text-xs">
                {Object.entries(p.specs).map(([k, v]) => (
                  <div key={k} className="py-2 flex justify-between gap-2">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-semibold text-slate-900 text-right">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-500">All Store Offers</div>
                {p.offers.map((off) => (
                  <div key={off.id} className="flex items-center justify-between text-xs py-1">
                    <span className="font-medium text-slate-700">{off.platformName}</span>
                    <button
                      type="button"
                      onClick={() => onOpenPlatformLink(off.platformSlug, off.platformName, off.affiliateUrl)}
                      className="font-mono font-semibold text-purple-700 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{formatINR(off.price)}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const showHero = !onlyWishlist && !searchQuery.trim() && selectedCategory === 'All' && !universalResult && !imageResult;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-10">
      {/* Universal AI Search Live Results Banner (Text, Voice, Image, or Google Search Grounding) */}
      {(searchingWeb || universalResult || imageResult) && (
        <section className="rounded-3xl border border-blue-200 bg-blue-50/40 p-5 sm:p-6 space-y-4">
          {imageResult && (
            <div className="bg-white rounded-2xl border border-purple-200 p-4 space-y-2">
              <div className="text-xs font-semibold text-purple-700">
                Visual Product Match · {imageResult.identified.category}
              </div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Identified: {imageResult.identified.productName} ({imageResult.identified.brand})
              </h2>
              <p className="text-xs text-slate-600">{imageResult.identified.summary}</p>
            </div>
          )}

          {searchingWeb && (
            <div className="text-sm font-medium text-blue-800 animate-pulse">
              Searching authorized shopping stores &amp; live web listings...
            </div>
          )}

          {universalResult && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Direct Multi-Platform Search for &ldquo;{universalResult.query}&rdquo;
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenAiAssistant('safety')}
                  className="text-xs font-semibold text-purple-700 hover:underline inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Seller Safety</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {universalResult.platformSearchLinks.map((link) => (
                  <button
                    key={link.slug}
                    type="button"
                    onClick={() => onOpenPlatformLink(link.slug, link.name, link.url)}
                    className="p-3 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-left transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-slate-900 truncate">{link.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{link.domain}</div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </button>
                ))}
              </div>

              {universalResult.webDiscovery && (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Live Grounded Web Price Insights</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {universalResult.webDiscovery.summary}
                  </p>
                  {universalResult.webDiscovery.groundedSources.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                      {universalResult.webDiscovery.groundedSources.map((src, i) => (
                        <a
                          key={i}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-700 hover:underline inline-flex items-center gap-1 bg-blue-50 px-2.5 py-1 rounded-lg"
                        >
                          <span className="max-w-[180px] truncate">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {universalResult.webError && (
                <p className="text-xs text-amber-800">{universalResult.webError}</p>
              )}
            </>
          )}
        </section>
      )}

      {/* Compact Hero Showcase so Products Appear Immediately */}
      {showHero && (
        <section className="ab-hero-surface rounded-3xl border border-slate-200 overflow-hidden">
          <div className="grid lg:grid-cols-12 gap-5 items-center p-5 sm:p-7">
            <div className="lg:col-span-7 space-y-3.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-700">
                <Store className="w-4 h-4" />
                <span>ALLBUY · {copy.tagline}</span>
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-4xl text-slate-900 tracking-tight leading-[1.1] text-balance">
                {copy.heroTitleLead}{' '}
                <span className="text-purple-700">{copy.heroTitleAccent}</span>
              </h1>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl">
                {copy.heroDesc}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAiAssistant('assistant')}
                  className="h-10 px-5 rounded-xl ab-accent-gradient text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-2 shadow-xs hover:opacity-95"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Ask AI Shopping Guide</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenGamingPage}
                  className="h-10 px-4 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-900 font-semibold text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Gaming Zone</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickFilter('student')}
                  className="h-10 px-4 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-900 font-semibold text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>{copy.studentBudget}</span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                Connected Stores:{' '}
                <span className="text-slate-700 font-medium">
                  {platforms.map((p) => p.name).join(' · ')}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                <img
                  src="/src/assets/images/allbuy_hero_showcase_1795869524049.jpg"
                  alt="ALLBUY multi-category product comparison showcase"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* All 18 Product Categories */}
      <section aria-label="Product categories" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-slate-900">
            {onlyWishlist ? 'Saved Wishlist' : `All ${categories.length} Shopping Categories`}
          </h2>
          <button
            type="button"
            onClick={() => setShowAllCats((v) => !v)}
            className="text-xs font-semibold text-purple-700 hover:underline inline-flex items-center gap-1"
          >
            <span>{showAllCats ? 'Compact View' : `Show All ${categories.length}`}</span>
            {showAllCats ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGamingPage}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 transition-colors min-h-[40px] inline-flex items-center gap-1.5"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Gaming Page</span>
          </button>
          {visibleCategories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  if (cat === 'All') {
                    onSelectCategory('All');
                  } else {
                    onOpenCategoryPage(cat);
                  }
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors min-h-[40px] ${
                  active
                    ? 'ab-accent-gradient text-white border-transparent'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-purple-300'
                }`}
              >
                {cat === 'All' ? `All (${products.length})` : cat}
              </button>
            );
          })}
        </div>

        {/* Brands Separate Pages Strip */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">Brands:</span>
          {Array.from(new Set(products.map((p) => p.brand)))
            .slice(0, 10)
            .map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => onOpenBrandPage(brand)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-purple-100 hover:text-purple-800 text-slate-700 transition-colors"
              >
                {brand}
              </button>
            ))}
          <button
            type="button"
            onClick={onOpenBrandsDirectory}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-purple-700 hover:underline"
          >
            All Brands →
          </button>
        </div>
      </section>

      {/* Filter & Sort Controls + All Products Together Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-slate-900">
            {onlyWishlist
              ? `Saved Wishlist (${filteredProducts.length})`
              : selectedCategory === 'All'
                ? `All Products Together (${filteredProducts.length})`
                : `${selectedCategory} (${filteredProducts.length})`}
          </h2>
          {(selectedCategory !== 'All' || quickFilter !== 'all' || maxPrice < 10000000) && (
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                setQuickFilter('all');
                setMaxPrice(10000000);
              }}
              className="text-xs font-semibold text-purple-700 hover:underline"
            >
              Show All {products.length} Products Together
            </button>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `${copy.allProducts} (${products.length})`, icon: null },
              { id: 'trending', label: copy.trendingNow, icon: TrendingUp },
              { id: 'deals', label: copy.bestDeals, icon: Flame },
              { id: 'student', label: 'Under ₹1,500', icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQuickFilter(tab.id as typeof quickFilter)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                    quickFilter === tab.id
                      ? 'bg-purple-100 text-purple-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {Icon && <Icon className="w-3.5 h-3.5 text-purple-700" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 ml-auto">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Budget:</span>
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
              >
                <option value={10000000}>All Budgets</option>
                <option value={1500}>Under ₹1,500</option>
                <option value={5000}>Under ₹5,000</option>
                <option value={15000}>Under ₹15,000</option>
                <option value={30000}>Under ₹30,000</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Cheapest First</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </label>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
            <p className="font-display font-bold text-lg text-slate-900">
              {onlyWishlist
                ? 'Your wishlist is empty'
                : 'No local feed matches — use "Live AI Search" above to check Amazon, Flipkart & all stores!'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                setQuickFilter('all');
                setMaxPrice(10000000);
              }}
              className="h-10 px-5 rounded-xl ab-accent-gradient text-white text-xs font-semibold"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {filteredProducts.map((product) => (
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
        )}
      </section>

      {/* Recently Viewed History */}
      {recentlyViewed.length > 0 && !onlyWishlist && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900">{copy.recentlyViewed}</h2>
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-blue-600" />
              <span>Pick up where you left off</span>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {recentlyViewed.slice(0, 3).map((p) => (
              <div
                key={`recent-${p.id}`}
                onClick={() => onOpenDetail(p)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 flex items-center gap-3 hover:border-purple-300 transition-colors"
              >
                <img
                  src={p.imageUrl}
                  alt={p.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl object-cover bg-slate-50 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-purple-700 truncate">{p.brand}</div>
                  <div className="text-sm font-semibold text-slate-900 line-clamp-1">{p.title}</div>
                  <div className="text-xs font-mono font-bold text-blue-700 mt-0.5 tabular-nums">
                    {formatINR(p.lowestPrice)} on {p.cheapestStore}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Google AdMob Banner Slot */}
      <AdMobBannerSlot placementId="allbuy_storefront" onOpenRewarded={onOpenRewardedAd} />
    </div>
  );
}
