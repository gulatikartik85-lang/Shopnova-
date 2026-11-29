import React, { useEffect, useState } from 'react';
import { Award, Bell, CheckCircle2, LogOut, Package, Plus, User as UserIcon } from 'lucide-react';
import {
  allbuyApi,
  type AllbuyUser,
  type AppLang,
  type BagItem,
  formatINR,
  type PriceAlert,
  type TrackedOrder,
} from '../lib/allbuyApi';

export function AccountAndOrdersPage({
  user,
  lang,
  priceAlerts,
  bagItems,
  onAuthSuccess,
  onLogout,
  onClearBag,
}: {
  user: AllbuyUser | null;
  lang: AppLang;
  priceAlerts: PriceAlert[];
  bagItems: BagItem[];
  onAuthSuccess: () => void;
  onLogout: () => void;
  onClearBag: () => void;
}): React.ReactElement {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [platformName, setPlatformName] = useState('Amazon');
  const [trackingId, setTrackingId] = useState('');
  const [trackNotice, setTrackNotice] = useState('');

  const loadOrders = async () => {
    if (!user) return;
    const res = await allbuyApi.fetchMyOrders();
    setOrders(res.orders);
  };

  useEffect(() => {
    if (user) loadOrders();
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authMode === 'register') {
        await allbuyApi.register({ name, email, password, preferredLang: lang });
      } else {
        await allbuyApi.login({ email, password });
      }
      onAuthSuccess();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAddTrackedOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const total = bagItems.reduce((acc, i) => acc + i.product.lowestPrice * i.quantity, 0);
    const items = bagItems.map((i) => ({
      title: i.product.title,
      price: i.product.lowestPrice,
      quantity: i.quantity,
    }));
    const res = await allbuyApi.trackExternalOrder({
      platformName,
      externalTrackingId: trackingId,
      items,
      totalAmount: total,
    });
    setTrackingId('');
    setTrackNotice(`Order ${res.orderNumber} added to shopping history!`);
    if (bagItems.length > 0) onClearBag();
    await loadOrders();
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl ab-accent-gradient text-white flex items-center justify-center mx-auto mb-3">
              <UserIcon className="w-6 h-6" />
            </div>
            <h1 className="font-display font-bold text-2xl text-slate-900">
              {authMode === 'login' ? 'Sign In to ALLBUY' : 'Create ALLBUY Account'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sync price drop alerts, wishlist, shopping history, and order tracking.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 rounded-lg text-xs font-semibold ${
                authMode === 'login' ? 'bg-white text-purple-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 rounded-lg text-xs font-semibold ${
                authMode === 'register' ? 'bg-white text-purple-700 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {authMode === 'register' && (
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
            )}
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
            />
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 chars)"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
            />
            {authError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-11 rounded-xl ab-accent-gradient text-white text-sm font-semibold"
            >
              {authBusy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <section className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900">{user.name}</h1>
          <p className="text-sm text-slate-500">{user.email}</p>
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-800 bg-purple-50 border border-purple-200 px-3 py-1 rounded-lg">
            <Award className="w-3.5 h-3.5" />
            <span className="font-mono">{user.rewardPoints}</span> ALLBUY Points
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-2 hover:bg-slate-50"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </section>

      {/* Price Drop Alerts */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-purple-700" />
          <span>Active Price Drop Alerts ({priceAlerts.length})</span>
        </h2>
        {priceAlerts.length === 0 ? (
          <p className="text-sm text-slate-500">
            No price alerts set yet. Open any product to track price drops automatically.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {priceAlerts.map((a) => (
              <div key={a.id} className="p-3.5 rounded-2xl border border-slate-200 flex items-center gap-3">
                <img
                  src={a.image_url}
                  alt={a.title}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-50"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{a.title}</div>
                  <div className="text-xs text-purple-700 font-mono">
                    Target: {formatINR(a.target_price)} · {a.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Track Partner Store Orders & Shopping History */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
          <Package className="w-5 h-5 text-blue-600" />
          <span>Order Tracking &amp; Shopping History</span>
        </h2>

        <form onSubmit={handleAddTrackedOrder} className="flex flex-wrap gap-2.5">
          <select
            value={platformName}
            onChange={(e) => setPlatformName(e.target.value)}
            className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
          >
            {['Amazon', 'Flipkart', 'Myntra', 'Ajio', 'Meesho', 'Croma', 'Reliance Digital', 'Tata CLiQ'].map(
              (st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              )
            )}
          </select>
          <input
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
            placeholder="Store Order / Tracking ID (optional if bag has items)"
            className="flex-1 min-w-[220px] h-10 px-3.5 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{bagItems.length > 0 ? `Track Bag (${bagItems.length} items)` : 'Track Order'}</span>
          </button>
        </form>

        {trackNotice && (
          <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{trackNotice}</span>
          </p>
        )}

        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">No tracked store orders yet.</p>
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div key={ord.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sm text-purple-700">
                    {ord.order_number} · {ord.platform_name}
                  </span>
                  <span className="text-xs font-semibold text-blue-700">
                    {ord.status} · {ord.external_tracking_id}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{ord.note}</p>
                {ord.total_amount > 0 && (
                  <div className="text-xs font-mono font-bold text-slate-900">
                    Total: {formatINR(ord.total_amount)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
