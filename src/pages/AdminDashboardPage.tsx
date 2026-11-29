import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Link2,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  type AdminOverview,
  allbuyApi,
  type AllbuyProduct,
  formatINR,
  hasAdminToken,
} from '../lib/allbuyApi';

export function AdminDashboardPage({
  categories,
  products,
  onCatalogChanged,
}: {
  categories: string[];
  products: AllbuyProduct[];
  onCatalogChanged: () => Promise<void>;
}): React.ReactElement {
  const [adminMode, setAdminMode] = useState<'loading' | 'unclaimed' | 'claimed' | 'env'>('loading');
  const [authenticated, setAuthenticated] = useState(hasAdminToken());
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'sources' | 'catalog' | 'categories' | 'analytics' | 'users'>(
    'sources'
  );
  const [notice, setNotice] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [tagDrafts, setTagDrafts] = useState<Record<number, string>>({});

  const [newListing, setNewListing] = useState({
    title: '',
    brand: '',
    category: categories[0] || 'Electronics',
    description: '',
    imageUrl: '/src/assets/images/prod_electronics_audio_1795851711442.jpg',
    platformName: 'Amazon',
    price: '',
    mrp: '',
    affiliateUrl: '',
    isSponsored: false,
  });

  const loadOverview = async () => {
    try {
      const data = await allbuyApi.fetchAdminOverview();
      setOverview(data);
      const drafts: Record<number, string> = {};
      for (const s of data.sources) drafts[s.id] = s.affiliate_tag || '';
      setTagDrafts(drafts);
    } catch {
      setAuthenticated(false);
    }
  };

  useEffect(() => {
    allbuyApi
      .fetchAdminStatus()
      .then((s) => {
        setAdminMode(s.mode);
        if (hasAdminToken()) {
          setAuthenticated(true);
          loadOverview();
        }
      })
      .catch(() => setAdminMode('claimed'));
  }, []);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (adminMode === 'unclaimed') {
        await allbuyApi.claimAdminPasscode(passcode);
      } else {
        await allbuyApi.loginAdminPasscode(passcode);
      }
      setAuthenticated(true);
      setPasscode('');
      await loadOverview();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotice('Image must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setNewListing((prev) => ({ ...prev, imageUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  if (adminMode === 'loading') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <div className="h-56 rounded-3xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl ab-accent-gradient text-white flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-display font-bold text-2xl text-slate-900">
              {adminMode === 'unclaimed' ? 'Set ALLBUY Admin Passcode' : 'ALLBUY Admin Panel'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {adminMode === 'unclaimed'
                ? 'Choose a passcode (min 6 characters) to manage store sources, categories, affiliate links, ads, and analytics.'
                : 'Enter your Admin passcode to open management controls.'}
            </p>
          </div>
          <form onSubmit={handlePasscodeSubmit} className="space-y-3">
            <input
              required
              type="password"
              minLength={6}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder={adminMode === 'unclaimed' ? 'Create Passcode' : 'Enter Passcode'}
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
              {authBusy ? 'Verifying...' : 'Open Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
          ALLBUY Admin &amp; Analytics Panel
        </h1>
        <p className="text-sm text-slate-500">
          Manage shopping platform sources, affiliate links, sponsored ads, categories, users, and
          app performance.
        </p>
      </div>

      {/* App Performance & Traffic KPIs */}
      {overview && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Server Uptime</span>
            </div>
            <div className="font-mono font-bold text-2xl text-slate-900 mt-2 tabular-nums">
              {overview.performance.uptimeSec}s
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Search className="w-4 h-4 text-blue-600" />
              <span>Universal Searches</span>
            </div>
            <div className="font-mono font-bold text-2xl text-slate-900 mt-2 tabular-nums">
              {overview.performance.totalSearches}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-purple-700" />
              <span>Affiliate Store Clicks</span>
            </div>
            <div className="font-mono font-bold text-2xl text-slate-900 mt-2 tabular-nums">
              {overview.performance.totalAffiliateClicks}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-purple-700" />
              <span>Monitored Users</span>
            </div>
            <div className="font-mono font-bold text-2xl text-slate-900 mt-2 tabular-nums">
              {overview.performance.totalUsers}
            </div>
          </div>
        </section>
      )}

      {notice && (
        <div className="rounded-2xl border border-purple-200 bg-purple-50 p-3.5 text-xs font-semibold text-purple-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-purple-700 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'sources', label: 'Product Sources & Tags' },
          { id: 'catalog', label: 'Affiliate Links & Ads' },
          { id: 'categories', label: 'Categories' },
          { id: 'analytics', label: 'Search & Ad Analytics' },
          { id: 'users', label: 'Users & Support' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`h-10 px-4 rounded-xl text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'ab-accent-gradient text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-purple-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Manage Shopping Websites & Affiliate Tags */}
      {tab === 'sources' && overview && (
        <section className="grid md:grid-cols-2 gap-4">
          {overview.sources.map((src) => (
            <div key={src.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900">{src.name}</h2>
                  <p className="text-xs text-slate-500">{src.domain}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await allbuyApi.updateAdminSource(src.id, { active: !src.active });
                    setNotice(`${src.name} source updated.`);
                    await Promise.all([loadOverview(), onCatalogChanged()]);
                  }}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold ${
                    src.active ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {src.active ? 'Active' : 'Paused'}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={tagDrafts[src.id] ?? ''}
                  onChange={(e) => setTagDrafts({ ...tagDrafts, [src.id]: e.target.value })}
                  placeholder="Affiliate tag / partner ID"
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await allbuyApi.updateAdminSource(src.id, { affiliateTag: tagDrafts[src.id] });
                    setNotice(`Updated affiliate tag for ${src.name}.`);
                    await loadOverview();
                  }}
                  className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  Save Tag
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Tab 2: Manage Affiliate Listings & Sponsored Ads */}
      {tab === 'catalog' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await allbuyApi.createAdminProduct({
                ...newListing,
                price: Number(newListing.price),
                mrp: Number(newListing.mrp || newListing.price),
              });
              setNewListing({
                ...newListing,
                title: '',
                brand: '',
                description: '',
                price: '',
                mrp: '',
                affiliateUrl: '',
              });
              setNotice('Verified affiliate product published.');
              await Promise.all([onCatalogChanged(), loadOverview()]);
            }}
            className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-3"
          >
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-purple-700" />
              <span>Add Affiliate Listing</span>
            </h2>
            <input
              required
              value={newListing.title}
              onChange={(e) => setNewListing({ ...newListing, title: e.target.value })}
              placeholder="Product Title"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={newListing.brand}
                onChange={(e) => setNewListing({ ...newListing, brand: e.target.value })}
                placeholder="Brand"
                className="h-10 px-3 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={newListing.category}
                onChange={(e) => setNewListing({ ...newListing, category: e.target.value })}
                className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={newListing.platformName}
                onChange={(e) => setNewListing({ ...newListing, platformName: e.target.value })}
                className="h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                {['Amazon', 'Flipkart', 'Myntra', 'Ajio', 'Meesho', 'Croma', 'Reliance Digital', 'Tata CLiQ'].map(
                  (s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  )
                )}
              </select>
              <input
                required
                type="number"
                min={1}
                value={newListing.price}
                onChange={(e) => setNewListing({ ...newListing, price: e.target.value })}
                placeholder="Price ₹"
                className="h-10 px-3 rounded-xl border border-slate-200 font-mono text-sm"
              />
              <input
                type="number"
                min={1}
                value={newListing.mrp}
                onChange={(e) => setNewListing({ ...newListing, mrp: e.target.value })}
                placeholder="MRP ₹"
                className="h-10 px-3 rounded-xl border border-slate-200 font-mono text-sm"
              />
            </div>
            <input
              required
              type="url"
              value={newListing.affiliateUrl}
              onChange={(e) => setNewListing({ ...newListing, affiliateUrl: e.target.value })}
              placeholder="Authorized Affiliate URL (https://...)"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
            />
            <div className="flex gap-2">
              <input
                value={newListing.imageUrl}
                onChange={(e) => setNewListing({ ...newListing, imageUrl: e.target.value })}
                placeholder="Product image URL"
                className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
              <label className="h-10 px-3 rounded-xl border border-purple-200 bg-purple-50 text-purple-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={newListing.isSponsored}
                onChange={(e) => setNewListing({ ...newListing, isSponsored: e.target.checked })}
                className="accent-purple-700"
              />
              <span>Mark as Clearly Labeled Sponsored Placement</span>
            </label>
            <button
              type="submit"
              className="w-full h-11 rounded-xl ab-accent-gradient text-white text-sm font-semibold"
            >
              Add Listing
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-50"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p.title}</div>
                    <div className="text-xs font-mono text-slate-500">
                      {formatINR(p.lowestPrice)} on {p.cheapestStore} ·{' '}
                      {p.isSponsored ? 'Sponsored' : 'Organic'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await allbuyApi.updateAdminProduct(p.id, { isSponsored: !p.isSponsored });
                      await onCatalogChanged();
                    }}
                    className="h-8 px-3 rounded-lg border border-slate-200 text-xs font-semibold hover:border-purple-300"
                  >
                    {p.isSponsored ? 'Remove Ad Label' : 'Sponsor Ad'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await allbuyApi.deleteAdminProduct(p.id);
                      await onCatalogChanged();
                    }}
                    className="h-8 w-8 rounded-lg border border-rose-200 text-rose-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Manage Categories */}
      {tab === 'categories' && overview && (
        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await allbuyApi.createAdminCategory(newCategory);
              setNewCategory('');
              setNotice('Category added.');
              await Promise.all([loadOverview(), onCatalogChanged()]);
            }}
            className="flex gap-2 max-w-md"
          >
            <input
              required
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category name..."
              className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl ab-accent-gradient text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <FolderKanban className="w-4 h-4" />
              <span>Add</span>
            </button>
          </form>

          <div className="grid sm:grid-cols-3 gap-3">
            {overview.categories.map((cat) => (
              <div
                key={cat.id}
                className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs font-semibold"
              >
                <span className="text-slate-900">{cat.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await allbuyApi.toggleAdminCategory(cat.id, !cat.active);
                    await Promise.all([loadOverview(), onCatalogChanged()]);
                  }}
                  className={`px-2.5 py-1 rounded-md ${
                    cat.active ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {cat.active ? 'Active' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Search & Ad Analytics */}
      {tab === 'analytics' && overview && (
        <section className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <span>Search Analytics (Text, Voice, Image, AI)</span>
            </h2>
            {overview.topSearches.length === 0 ? (
              <p className="text-xs text-slate-500">No search queries recorded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {overview.topSearches.map((s, i) => (
                  <li key={i} className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-slate-900">
                      {s.query} <span className="text-xs text-slate-400">({s.search_mode})</span>
                    </span>
                    <span className="font-mono font-bold text-purple-700 tabular-nums">
                      {s.count}×
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900">
              Affiliate Clicks &amp; AdMob Events
            </h2>
            <div className="space-y-2 text-sm">
              {overview.affiliateClicks.map((ac) => (
                <div key={ac.platform_slug} className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="capitalize font-medium text-slate-800">{ac.platform_slug}</span>
                  <span className="font-mono font-bold text-blue-700">{ac.clicks} clicks</span>
                </div>
              ))}
              {overview.adStats.map((ad) => (
                <div key={ad.event_type} className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-700">AdMob {ad.event_type}</span>
                  <span className="font-mono font-bold text-purple-700">{ad.count}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tab 5: Users & Support */}
      {tab === 'users' && overview && (
        <div className="space-y-6">
          <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Points</th>
                  <th className="px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{u.name}</td>
                    <td className="px-5 py-3 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3 font-mono font-bold tabular-nums">{u.reward_points}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await allbuyApi.adjustAdminUserPoints(u.id, 50);
                          await loadOverview();
                        }}
                        className="h-8 px-3 rounded-lg bg-purple-50 text-purple-800 text-xs font-semibold"
                      >
                        +50 Pts
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {overview.supportMessages.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display font-bold text-lg text-slate-900">Support Tickets</h2>
              {overview.supportMessages.map((m) => (
                <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-4 text-sm">
                  <div className="text-xs font-semibold text-slate-900">
                    {m.name} ({m.email})
                  </div>
                  <p className="text-slate-600 mt-1">{m.message}</p>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
