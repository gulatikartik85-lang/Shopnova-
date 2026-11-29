import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Gamepad2,
  Grid,
  LayoutGrid,
  Tag,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import {
  type AllbuyProduct,
  type AppLang,
  formatINR,
  type PlatformSource,
} from '../lib/allbuyApi';

export function CategoryDirectoryPage({
  categories,
  products,
  platforms,
  onOpenCategoryPage,
  onOpenGamingPage,
  onOpenAllProducts,
}: {
  categories: string[];
  products: AllbuyProduct[];
  platforms: PlatformSource[];
  onOpenCategoryPage: (categoryName: string) => void;
  onOpenGamingPage: () => void;
  onOpenAllProducts: () => void;
}): React.ReactElement {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
            All {categories.length} Categories &amp; Separate Store Pages
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Open any category on its own dedicated page, jump into Gaming &amp; Play Zone, or view
            all {products.length} products together.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenGamingPage}
            className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Open Gaming Page</span>
          </button>
          <button
            type="button"
            onClick={onOpenAllProducts}
            className="h-10 px-4 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>All {products.length} Products Together</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => {
          const catProducts = products.filter((p) => p.category === cat);
          const lead = catProducts[0];
          const lowest = catProducts.length
            ? Math.min(...catProducts.map((p) => p.lowestPrice))
            : 0;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onOpenCategoryPage(cat)}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-purple-400 hover:shadow-md p-4 text-left flex items-center gap-4 transition-all"
            >
              <div className="w-20 h-20 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0">
                {lead ? (
                  <img
                    src={lead.imageUrl}
                    alt={cat}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <Grid className="w-6 h-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="font-display font-bold text-base text-slate-900 group-hover:text-purple-700 truncate">
                  {cat}
                </div>
                <div className="text-xs text-slate-500">
                  {catProducts.length} verified{' '}
                  {catProducts.length === 1 ? 'listing' : 'listings'} · {platforms.length} stores
                </div>
                {lowest > 0 && (
                  <div className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                    Starts from {formatINR(lowest)}
                  </div>
                )}
              </div>

              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-700 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SingleCategoryPage({
  categoryName,
  categories,
  products,
  platforms,
  lang,
  wishlistIds,
  compareList,
  onSelectCategoryPage,
  onToggleWishlist,
  onToggleCompare,
  onAddToBag,
  onOpenDetail,
  onBuyDirect,
  onOpenPlatformLink,
  onBackDirectory,
  onBackAllProducts,
}: {
  categoryName: string;
  categories: string[];
  products: AllbuyProduct[];
  platforms: PlatformSource[];
  lang: AppLang;
  wishlistIds: number[];
  compareList: AllbuyProduct[];
  onSelectCategoryPage: (cat: string) => void;
  onToggleWishlist: (id: number) => void;
  onToggleCompare: (p: AllbuyProduct) => void;
  onAddToBag: (p: AllbuyProduct) => void;
  onOpenDetail: (p: AllbuyProduct) => void;
  onBuyDirect: (p: AllbuyProduct) => void;
  onOpenPlatformLink: (slug: string, name: string, url: string) => void;
  onBackDirectory: () => void;
  onBackAllProducts: () => void;
}): React.ReactElement {
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>(
    'featured'
  );

  const catProducts = useMemo(() => {
    const list = products.filter((p) => p.category === categoryName);
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.lowestPrice - b.lowestPrice);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.lowestPrice - a.lowestPrice);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.ratingAvg - a.ratingAvg);
    return list;
  }, [products, categoryName, sortBy]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <button
            type="button"
            onClick={onBackAllProducts}
            className="text-purple-700 hover:underline inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Products Together</span>
          </button>
          <span className="text-slate-300">/</span>
          <button
            type="button"
            onClick={onBackDirectory}
            className="text-slate-600 hover:text-purple-700"
          >
            Categories
          </button>
          <span className="text-slate-300">/</span>
          <span className="text-slate-900">{categoryName}</span>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600">
          <span>Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Cheapest First</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </label>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700">
            <Tag className="w-3.5 h-3.5" />
            <span>Dedicated Category Page</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
            {categoryName} ({catProducts.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Compare verified prices across {platforms.map((p) => p.name).join(', ')} or search
            live listings directly on each store.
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
              className="h-9 px-3 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-900 text-xs font-semibold inline-flex items-center gap-1"
            >
              <span>Search {plat.name}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {catProducts.map((product) => (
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

      {/* Quick switcher to jump to any of the other separate category pages */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-sm text-slate-900">
            Next &amp; Separate Category Pages
          </h2>
          {categories.length > 1 && (() => {
            const idx = categories.indexOf(categoryName);
            const prevCat = categories[(idx - 1 + categories.length) % categories.length];
            const nextCat = categories[(idx + 1) % categories.length];
            return (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCategoryPage(prevCat)}
                  className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{prevCat}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategoryPage(nextCat)}
                  className="h-9 px-3.5 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <span>Next: {nextCat}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })()}
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onSelectCategoryPage(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                c === categoryName
                  ? 'ab-accent-gradient text-white border-transparent'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-purple-300'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
