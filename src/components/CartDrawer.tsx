import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { type BagItem, formatINR } from '../lib/allbuyApi';

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onBuyStoreLink,
  onTrackInOrders,
}: {
  open: boolean;
  onClose: () => void;
  items: BagItem[];
  onUpdateQty: (productId: number, delta: number) => void;
  onRemove: (productId: number) => void;
  onBuyStoreLink: (item: BagItem) => void;
  onTrackInOrders: () => void;
}): React.ReactElement | null {
  if (!open) return null;

  const totalBestPrice = items.reduce((acc, i) => acc + i.product.lowestPrice * i.quantity, 0);
  const totalMrp = items.reduce(
    (acc, i) => acc + Math.max(i.product.mrp, i.product.lowestPrice) * i.quantity,
    0
  );
  const totalSaved = Math.max(0, totalMrp - totalBestPrice);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200"
        role="dialog"
        aria-label="ALLBUY Shopping Bag"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-purple-700" />
            <h2 className="font-display font-bold text-lg text-slate-900">Your ALLBUY Bag</h2>
            <span className="text-xs font-mono text-slate-500">({items.length})</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {totalSaved > 0 && (
          <div className="px-5 py-2.5 bg-blue-50 border-b border-blue-100 flex items-center gap-2 text-xs text-blue-900 font-medium">
            <Sparkles className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              ALLBUY Price Comparison is saving you{' '}
              <strong className="font-mono">{formatINR(totalSaved)}</strong> vs MRP!
            </span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="font-display font-semibold text-slate-900">Your bag is empty</p>
              <p className="text-sm text-slate-500 mt-1">
                Save products from any category to compare stores and calculate total savings.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.product.id}
                className="flex gap-3.5 pb-4 border-b border-slate-100"
              >
                <img
                  src={item.product.imageUrl}
                  alt={item.product.title}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-semibold text-purple-700">
                    Cheapest on {item.product.cheapestStore}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                    {item.product.title}
                  </h3>

                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, -1)}
                        className="w-7 h-7 flex items-center justify-center text-slate-600"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-mono font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, 1)}
                        className="w-7 h-7 flex items-center justify-center text-slate-600"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                        {formatINR(item.product.lowestPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(item.product.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBuyStoreLink(item)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    <span>Buy on {item.product.cheapestStore}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Best Combined Total</span>
              <span className="font-mono font-bold text-lg text-slate-900 tabular-nums">
                {formatINR(totalBestPrice)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onTrackInOrders();
              }}
              className="w-full h-11 rounded-xl ab-accent-gradient text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Purchase to Order Tracker</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
