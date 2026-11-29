import React from 'react';
import { motion } from 'motion/react';
import { ExternalLink, Heart, Scale, ShoppingBag, Star } from 'lucide-react';
import {
  type AllbuyProduct,
  type AppLang,
  calcDiscountPct,
  formatINR,
} from '../lib/allbuyApi';
import { UI_COPY } from '../lib/i18n';

export function ProductCard({
  product,
  lang,
  wishlisted,
  compared,
  onToggleWishlist,
  onToggleCompare,
  onAddToBag,
  onOpenDetail,
  onBuyDirect,
}: {
  product: AllbuyProduct;
  lang: AppLang;
  wishlisted: boolean;
  compared: boolean;
  onToggleWishlist: (id: number) => void;
  onToggleCompare: (p: AllbuyProduct) => void;
  onAddToBag: (p: AllbuyProduct) => void;
  onOpenDetail: (p: AllbuyProduct) => void;
  onBuyDirect: (p: AllbuyProduct) => void;
}): React.ReactElement {
  const copy = UI_COPY[lang];
  const discountPct = calcDiscountPct(product.lowestPrice, product.mrp);

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="group bg-white rounded-2xl border border-slate-200 hover:border-purple-300 hover:shadow-md transition-colors flex flex-col overflow-hidden"
    >
      <div className="relative aspect-square bg-slate-50 overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="w-full h-full block focus:outline-none"
        >
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          />
        </button>

        {(product.isSponsored || product.isBestDeal) && (
          <span className="absolute top-3 left-3 rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-purple-800">
            {product.isSponsored
              ? 'Sponsored'
              : discountPct > 0
                ? `${discountPct}% Off`
                : 'Best Deal'}
          </span>
        )}

        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className="w-9 h-9 rounded-full bg-white/95 border border-slate-200 flex items-center justify-center hover:bg-purple-50 transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${
                wishlisted ? 'fill-purple-600 text-purple-600' : 'text-slate-600'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(product)}
            aria-label="Compare product"
            title="Compare specs & price"
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
              compared
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white/95 border-slate-200 text-slate-600 hover:bg-blue-50'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-3 sm:p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-slate-500 mb-1">
          <span className="font-semibold text-purple-700 truncate">
            {product.brand} · {product.category}
          </span>
          <span className="inline-flex items-center gap-0.5 font-mono text-slate-700 shrink-0 tabular-nums">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
            {product.ratingAvg.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="text-left font-display font-semibold text-xs sm:text-[15px] text-slate-900 hover:text-purple-700 line-clamp-2 leading-snug mb-2"
        >
          {product.title}
        </button>

        <div className="mt-auto space-y-2.5 pt-1.5">
          <div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="font-mono font-bold text-sm sm:text-lg text-slate-900 tabular-nums">
                {formatINR(product.lowestPrice)}
              </span>
              {product.mrp > product.lowestPrice && (
                <span className="font-mono text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
              )}
            </div>
            <div className="text-[11px] sm:text-xs font-medium text-blue-700 mt-0.5 truncate">
              {copy.cheapestOn} <strong>{product.cheapestStore}</strong> · {product.offers.length} stores
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onAddToBag(product)}
              className="h-9 sm:h-10 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors px-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{copy.addToBag}</span>
            </button>
            <button
              type="button"
              onClick={() => onBuyDirect(product)}
              className="h-9 sm:h-10 rounded-xl ab-accent-gradient text-white text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 hover:opacity-95 transition-opacity px-1.5"
            >
              <span className="truncate">{copy.buyAtCheapest}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
