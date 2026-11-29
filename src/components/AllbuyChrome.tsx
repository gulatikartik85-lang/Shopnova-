import React, { useEffect, useState } from 'react';
import {
  Bell,
  Calculator,
  Camera,
  Download,
  Eye,
  Heart,
  Home,
  Languages,
  Mic,
  MicOff,
  Package,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react';
import { type AllbuyUser, type AppLang, type UserNotification } from '../lib/allbuyApi';
import { UI_COPY } from '../lib/i18n';

export type ActiveRoute =
  | 'home'
  | 'gaming'
  | 'categories'
  | 'category'
  | 'brands'
  | 'brand'
  | 'compare'
  | 'wishlist'
  | 'orders'
  | 'account'
  | 'admin'
  | 'product'
  | 'privacy'
  | 'terms'
  | 'support';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function OfflineIndicator(): React.ReactElement | null {
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
    >
      <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
      <span>Offline mode: Cached comparisons stay available until connection returns.</span>
    </div>
  );
}

export function PWAInstallButton(): React.ReactElement | null {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      typeof window !== 'undefined' &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    if (standalone) {
      setIsInstalled(true);
      return;
    }
    const handlePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (isInstalled || !deferredPrompt) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 px-3 py-2 text-xs font-semibold min-h-[40px] whitespace-nowrap shrink-0"
    >
      <Download className="w-3.5 h-3.5" />
      <span>Install App</span>
    </button>
  );
}

interface TopHeaderProps {
  route: ActiveRoute;
  onNavigate: (r: ActiveRoute) => void;
  lang: AppLang;
  onToggleLang: () => void;
  easyRead: boolean;
  onToggleEasyRead: () => void;
  bagCount: number;
  onOpenBag: () => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSubmitSearch: (mode: 'text' | 'voice' | 'ai', queryOverride?: string) => void;
  onImageFileSelected: (file: File) => void;
  imageBusy: boolean;
  user: AllbuyUser | null;
  notifications: UserNotification[];
  onMarkNotificationsRead: () => void;
  onOpenAiAssistant: () => void;
  onOpenSavingsCalc: () => void;
}

export function TopHeader({
  route,
  onNavigate,
  lang,
  onToggleLang,
  easyRead,
  onToggleEasyRead,
  bagCount,
  onOpenBag,
  searchQuery,
  onSearchQueryChange,
  onSubmitSearch,
  onImageFileSelected,
  imageBusy,
  user,
  notifications,
  onMarkNotificationsRead,
  onOpenAiAssistant,
  onOpenSavingsCalc,
}: TopHeaderProps): React.ReactElement {
  const copy = UI_COPY[lang];
  const [notifOpen, setNotifOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const startVoiceSearch = () => {
    setVoiceError('');
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError('Voice search requires Chrome, Edge, or Android WebView speech support.');
      return;
    }

    interface SimpleRec {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    }

    const rec = new SpeechRec() as SimpleRec;
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        onSearchQueryChange(transcript);
        onSubmitSearch('voice', transcript);
      }
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceError('Could not hear speech. Please try again or type your search.');
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const navLinks: Array<{ id: ActiveRoute; label: string }> = [
    { id: 'home', label: lang === 'hi' ? 'सभी प्रोडक्ट्स' : 'All Products' },
    { id: 'gaming', label: lang === 'hi' ? 'गेमिंग' : 'Gaming' },
    { id: 'categories', label: lang === 'hi' ? 'कैटेगरी पेजेस' : 'Categories' },
    { id: 'brands', label: lang === 'hi' ? 'ब्रांड पेजेस' : 'Brands' },
    { id: 'compare', label: copy.navCompare },
    { id: 'orders', label: copy.navOrders },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      {/* Strict 3-Zone Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display font-extrabold text-xl tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2 focus:outline-none"
        >
          <span className="w-8 h-8 rounded-lg ab-accent-gradient flex items-center justify-center text-white">
            <Search className="w-4 h-4" />
          </span>
          <span>ALLBUY</span>
        </button>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-5">
          {navLinks.map((item) => {
            const active =
              route === item.id ||
              (item.id === 'categories' && route === 'category') ||
              (item.id === 'brands' && route === 'brand');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-semibold whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
                  active
                    ? 'text-purple-700 border-purple-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 rounded-xl ab-accent-gradient text-white px-4 py-2 text-sm font-semibold shadow-xs hover:opacity-95 transition-opacity min-h-[42px] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{copy.bagLabel}</span>
            <span className="font-mono text-xs bg-white/20 px-1.5 py-0.5 rounded-md tabular-nums">
              {bagCount}
            </span>
          </button>
        </div>
      </div>

      {/* Universal AI Search, Voice, Photo Upload, Hindi/English & Accessibility Bar */}
      <div className="border-t border-slate-100 bg-slate-50/75">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 space-y-1.5">
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitSearch('text');
              }}
              className="relative flex-1 min-w-[230px] flex items-center gap-1.5"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  aria-label="Universal product search"
                  className="w-full h-11 pl-10 pr-24 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-blue-100"
                />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={startVoiceSearch}
                    title={copy.voiceSearch}
                    aria-label={copy.voiceSearch}
                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                      listening
                        ? 'bg-rose-100 text-rose-700'
                        : 'text-slate-500 hover:bg-purple-50 hover:text-purple-700'
                    }`}
                  >
                    {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>

                  <label
                    title={copy.imageSearch}
                    aria-label={copy.imageSearch}
                    className={`h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                      imageBusy
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-slate-500 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                  >
                    <Camera className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onImageFileSelected(f);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                {copy.aiWebSearch}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="h-10 px-3 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Guide</span>
              </button>

              <button
                type="button"
                onClick={onOpenSavingsCalc}
                className="h-10 px-3 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{copy.savingsCalc}</span>
              </button>

              <button
                type="button"
                onClick={onToggleLang}
                aria-label="Switch English or Hindi"
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Languages className="w-3.5 h-3.5 text-purple-700" />
                <span>{lang === 'en' ? 'EN / हिन्दी' : 'हिन्दी / EN'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleEasyRead}
                aria-pressed={easyRead}
                className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  easyRead
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">{copy.easyRead}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = !notifOpen;
                    setNotifOpen(next);
                    if (next && unreadCount > 0) onMarkNotificationsRead();
                  }}
                  aria-label="Price drop alerts and notifications"
                  className="relative h-10 w-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-700"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 z-50">
                    <h3 className="font-display font-bold text-sm text-slate-900 mb-2">
                      Price Drop &amp; Order Alerts
                    </h3>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {user
                          ? 'No alerts yet. Set a Price Drop Alert on any product!'
                          : 'Sign in to track price drops across Amazon, Flipkart & more.'}
                      </p>
                    ) : (
                      <ul className="space-y-2 max-h-60 overflow-y-auto">
                        {notifications.map((n) => (
                          <li
                            key={n.id}
                            className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                          >
                            <div className="font-semibold text-slate-900">{n.title}</div>
                            <div className="text-slate-600 mt-0.5">{n.body}</div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('wishlist')}
                aria-label="Wishlist"
                title={copy.navWishlist}
                className={`h-10 w-10 rounded-xl border flex items-center justify-center transition-colors ${
                  route === 'wishlist'
                    ? 'border-purple-600 bg-purple-50 text-purple-700'
                    : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Heart className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`h-10 px-3 rounded-xl border text-xs font-semibold whitespace-nowrap hidden sm:inline-flex items-center ${
                  route === 'admin'
                    ? 'border-purple-600 bg-purple-50 text-purple-700'
                    : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                }`}
              >
                {copy.navAdmin}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-purple-700" />
                <span className="max-w-[90px] truncate">
                  {user ? user.name.split(' ')[0] : 'Sign In'}
                </span>
              </button>
            </div>
          </div>

          {voiceError && <p className="text-xs text-rose-600">{voiceError}</p>}
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  route,
  onNavigate,
  bagCount,
  onOpenBag,
}: {
  route: ActiveRoute;
  onNavigate: (r: ActiveRoute) => void;
  bagCount: number;
  onOpenBag: () => void;
}): React.ReactElement {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="grid grid-cols-5 h-14">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            route === 'home' ? 'text-purple-700' : 'text-slate-500'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>All</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('gaming')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            route === 'gaming' ? 'text-purple-700' : 'text-slate-500'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Gaming</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('categories')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            route === 'categories' || route === 'category' ? 'text-purple-700' : 'text-slate-500'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Pages</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('wishlist')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            route === 'wishlist' ? 'text-purple-700' : 'text-slate-500'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>Wishlist</span>
        </button>
        <button
          type="button"
          onClick={bagCount > 0 ? onOpenBag : () => onNavigate('orders')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            route === 'orders' ? 'text-purple-700' : 'text-slate-600'
          }`}
        >
          <Package className="w-4 h-4 text-blue-600" />
          <span>{bagCount > 0 ? `Bag (${bagCount})` : 'Orders'}</span>
        </button>
      </div>
    </nav>
  );
}

export function StoreFooter({
  onNavigate,
  onSelectCategory,
  onOpenSupport,
}: {
  onNavigate: (r: ActiveRoute) => void;
  onSelectCategory: (cat: string) => void;
  onOpenSupport: () => void;
}): React.ReactElement {
  return (
    <footer className="bg-slate-950 text-slate-300 mt-20 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 text-white font-display font-bold text-xl">
            <span className="w-8 h-8 rounded-lg ab-accent-gradient flex items-center justify-center">
              <Search className="w-4 h-4" />
            </span>
            <span>ALLBUY</span>
          </div>
          <p className="text-sm text-slate-400 mt-3 leading-relaxed">
            ALLBUY – Everything Shopping. Real multi-store price comparison, voice &amp; photo
            search, AI shopping safety, and direct authorized store links.
          </p>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-3">
            Connected Platforms
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Amazon · Flipkart · Myntra · Ajio · Meesho · Croma · Reliance Digital · Tata CLiQ
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onNavigate('categories');
            }}
            className="mt-3 text-xs text-blue-400 hover:underline block"
          >
            Browse all 18 separate category pages
          </button>
          <button
            type="button"
            onClick={() => onNavigate('gaming')}
            className="mt-1.5 text-xs text-purple-400 hover:underline block"
          >
            Open Gaming Store &amp; Play Zone
          </button>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-3">Help Everyone</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <button
                type="button"
                onClick={onOpenSupport}
                className="text-slate-400 hover:text-white transition-colors"
              >
                AI Support &amp; Safety Check
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="text-slate-400 hover:text-white transition-colors"
              >
                FAQs &amp; Helpdesk
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="text-slate-400 hover:text-white transition-colors"
              >
                Order Tracking &amp; History
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="text-slate-400 hover:text-white transition-colors"
              >
                Admin Panel
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-semibold text-white text-sm mb-3">Trust &amp; Policies</h4>
          <ul className="space-y-2 text-sm">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="text-slate-400 hover:text-white transition-colors"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('terms')}
                className="text-slate-400 hover:text-white transition-colors"
              >
                Terms &amp; Affiliate Disclosure
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-5 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} ALLBUY – Everything Shopping. Prices and availability reflect
        authorized store sources.
      </div>
    </footer>
  );
}
