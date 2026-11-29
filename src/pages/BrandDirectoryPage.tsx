import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ExternalLink,
  Gamepad2,
  LayoutGrid,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import {
  type AllbuyProduct,
  type AppLang,
  formatINR,
  type PlatformSource,
} from '../lib/allbuyApi';

export function BrandDirectoryPage({
  products,
  platforms,
  onOpenBrandPage,
  onOpenGamingPage,
  onOpenAllProducts,
}: {
  products: AllbuyProduct[];
  platforms: PlatformSource[];
  onOpenBrandPage: (brandName: string) => void;
  onOpenGamingPage: () => void;
  onOpenAllProducts: () => void;
}): React.ReactElement {
  const brands = useMemo(() => {
    const map = new Map<string, AllbuyProduct[]>();
    for (const p of products) {
      const list = map.get(p.brand) || [];
      list.push(p);
      map.set(p.brand, list);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      items,
      lowest: Math.min(...items.map((i) => i.lowestPrice)),
      lead: items[0],
    }));
  }, [products]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
            All {brands.length} Brands &amp; Separate Brand Store Pages
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tap any brand below to open its own separate brand page, or browse all {products.length}{' '}
            products together.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenGamingPage}
            className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Gaming Page</span>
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
        {brands.map((brand) => (
          <button
            key={brand.name}
            type="button"
            onClick={() => onOpenBrandPage(brand.name)}
            className="group bg-white rounded-2xl border border-slate-200 hover:border-purple-400 hover:shadow-md p-4 text-left flex items-center gap-4 transition-all"
          >
            <div className="w-20 h-20 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden shrink-0">
              <img
                src={brand.lead.imageUrl}
                alt={brand.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-display font-bold text-base text-slate-900 group-hover:text-purple-700 truncate">
                {brand.name}
              </div>
              <div className="text-xs text-slate-500">
                {brand.items.length} verified{' '}
                {brand.items.length === 1 ? 'product' : 'products'} · {platforms.length} stores
              </div>
              <div className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                Starts from {formatINR(brand.lowest)}
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-700 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function SingleBrandPage({
  brandName,
  products,
  platforms,
  lang,
  wishlistIds,
  compareList,
  onSelectBrandPage,
  onToggleWishlist,
  onToggleCompare,
  onAddToBag,
  onOpenDetail,
  onBuyDirect,
  onOpenPlatformLink,
  onBackDirectory,
  onBackAllProducts,
}: {
  brandName: string;
  products: AllbuyProduct[];
  platforms: PlatformSource[];
  lang: AppLang;
  wishlistIds: number[];
  compareList: AllbuyProduct[];
  onSelectBrandPage: (brand: string) => void;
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

  const allBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand))),
    [products]
  );

  const brandProducts = useMemo(() => {
    const list = products.filter((p) => p.brand === brandName);
    if (sortBy === 'price_asc') return [...list].sort((a, b) => a.lowestPrice - b.lowestPrice);
    if (sortBy === 'price_desc') return [...list].sort((a, b) => b.lowestPrice - a.lowestPrice);
    if (sortBy === 'rating') return [...list].sort((a, b) => b.ratingAvg - a.ratingAvg);
    return list;
  }, [products, brandName, sortBy]);

  const idx = allBrands.indexOf(brandName);
  const prevBrand = allBrands[(idx - 1 + allBrands.length) % Math.max(1, allBrands.length)];
  const nextBrand = allBrands[(idx + 1) % Math.max(1, allBrands.length)];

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
            Brands
          </button>
          <span className="text-slate-300">/</span>
          <span className="text-slate-900">{brandName}</span>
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
            <Award className="w-4 h-4" />
            <span>Official Brand Comparison Page</span>
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
            {brandName} ({brandProducts.length})
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Compare authentic {brandName} products across {platforms.map((p) => p.name).join(', ')}.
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
              <span>{brandName} on {plat.name}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
        {brandProducts.map((product) => (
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

      {allBrands.length > 1 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-sm text-slate-900">
              Next &amp; Separate Brand Pages
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectBrandPage(prevBrand)}
                className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{prevBrand}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectBrandPage(nextBrand)}
                className="h-9 px-3.5 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <span>Next: {nextBrand}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {allBrands.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => onSelectBrandPage(b)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  b === brandName
                    ? 'ab-accent-gradient text-white border-transparent'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-purple-300'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
