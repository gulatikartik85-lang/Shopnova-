import React, { useEffect, useState } from 'react';
import {
  allbuyApi,
  type AllbuyProduct,
  type AllbuyUser,
  type AppLang,
  type BagItem,
  type ImageSearchResult,
  type PlatformSource,
  type PriceAlert,
  type UniversalSearchResult,
  type UserNotification,
} from './lib/allbuyApi';
import {
  type ActiveRoute,
  MobileBottomNav,
  OfflineIndicator,
  StoreFooter,
  TopHeader,
} from './components/AllbuyChrome';
import { CartDrawer } from './components/CartDrawer';
import { RewardedVideoModal } from './components/AdMobWidgets';
import { AiShoppingWidget } from './components/AiShoppingWidget';
import { StorefrontPage } from './pages/StorefrontPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { AccountAndOrdersPage } from './pages/AccountAndOrdersPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { GamingPage } from './pages/GamingPage';
import { CategoryDirectoryPage, SingleCategoryPage } from './pages/CategoryDirectoryPage';
import { BrandDirectoryPage, SingleBrandPage } from './pages/BrandDirectoryPage';
import {
  PrivacyPolicyPage,
  SaveMoneyCalculatorModal,
  SupportTicketPage,
  TermsPage,
} from './pages/LegalPages';

const BAG_STORAGE_KEY = 'allbuy_bag_v1';
const RECENT_STORAGE_KEY = 'allbuy_recent_v1';

export default function App(): React.ReactElement {
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [lang, setLang] = useState<AppLang>('en');
  const [easyRead, setEasyRead] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('Apple');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [universalResult, setUniversalResult] = useState<UniversalSearchResult | null>(null);
  const [imageResult, setImageResult] = useState<ImageSearchResult | null>(null);
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  const [categories, setCategories] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<PlatformSource[]>([]);
  const [products, setProducts] = useState<AllbuyProduct[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [user, setUser] = useState<AllbuyUser | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);

  const [compareList, setCompareList] = useState<AllbuyProduct[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState<BagItem[]>(() => {
    try {
      const saved = localStorage.getItem(BAG_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as BagItem[]) : [];
    } catch {
      return [];
    }
  });
  const [recentIds, setRecentIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [rewardedOpen, setRewardedOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMode, setAiMode] = useState<'assistant' | 'compare' | 'safety' | 'support'>('assistant');

  const loadCatalog = async () => {
    try {
      const data = await allbuyApi.fetchStorefront();
      setCategories(data.categories);
      setPlatforms(data.platforms);
      setProducts(data.products);
    } finally {
      setLoadingCatalog(false);
    }
  };

  const refreshMe = async () => {
    try {
      const me = await allbuyApi.fetchMe();
      setUser(me.user);
      setWishlistIds(me.wishlistIds);
      setPriceAlerts(me.priceAlerts);
      setNotifications(me.notifications);
    } catch {
      setUser(null);
      setWishlistIds([]);
      setPriceAlerts([]);
      setNotifications([]);
    }
  };

  useEffect(() => {
    loadCatalog();
    refreshMe();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('easy-read', easyRead);
  }, [easyRead]);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentIds));
    } catch {
      // ignore storage errors
    }
  }, [recentIds]);

  const handleUniversalSearch = async (
    mode: 'text' | 'voice' | 'ai',
    queryOverride?: string
  ) => {
    const q = (queryOverride ?? searchQuery).trim();
    if (!q) {
      setUniversalResult(null);
      return;
    }
    setRoute('home');
    setImageResult(null);
    setSearchingWeb(true);
    try {
      const res = await allbuyApi.universalSearch({
        query: q,
        mode,
        category: selectedCategory,
        language: lang,
        includeWebGrounding: true,
      });
      setUniversalResult(res);
    } finally {
      setSearchingWeb(false);
    }
  };

  const handleImageSearch = async (file: File) => {
    if (file.size > 3 * 1024 * 1024) return;
    setRoute('home');
    setImageBusy(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await allbuyApi.imageSearch(String(reader.result || ''), lang);
        setImageResult(res);
        setSearchQuery(res.identified.searchQuery);
        const univ = await allbuyApi.universalSearch({
          query: res.identified.searchQuery,
          mode: 'image',
          category: 'All',
          language: lang,
          includeWebGrounding: true,
        });
        setUniversalResult(univ);
      } finally {
        setImageBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenDetail = (p: AllbuyProduct) => {
    setSelectedProductId(p.id);
    setRecentIds((prev) => [p.id, ...prev.filter((id) => id !== p.id)].slice(0, 6));
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPlatformLink = (
    platformSlug: string,
    _name: string,
    url: string,
    productId?: number
  ) => {
    allbuyApi
      .trackAffiliateClick({
        platformSlug,
        productId,
        queryContext: searchQuery,
        url,
      })
      .catch(() => undefined);

    if (/^https?:\/\//i.test(url)) {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    }
  };

  const addToBag = (product: AllbuyProduct) => {
    setBag((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: Math.min(20, i.quantity + 1) } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setBagOpen(true);
  };

  const handleToggleCompare = (product: AllbuyProduct) => {
    setCompareList((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        return prev.filter((p) => p.id !== product.id);
      }
      return [...prev.slice(-2), product];
    });
  };

  const handleToggleWishlist = async (productId: number) => {
    if (!user) {
      setRoute('account');
      return;
    }
    const res = await allbuyApi.toggleWishlist(productId);
    setWishlistIds(res.wishlistIds);
  };

  const recentlyViewedProducts = recentIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is AllbuyProduct => Boolean(p));

  const bagCount = bag.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <OfflineIndicator />

      <TopHeader
        route={route}
        onNavigate={(r) => {
          if (r === 'home') {
            setSelectedCategory('All');
          }
          setRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
        easyRead={easyRead}
        onToggleEasyRead={() => setEasyRead((v) => !v)}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
        searchQuery={searchQuery}
        onSearchQueryChange={(q) => {
          setSearchQuery(q);
          if (!q.trim()) {
            setUniversalResult(null);
            setImageResult(null);
          }
        }}
        onSubmitSearch={handleUniversalSearch}
        onImageFileSelected={handleImageSearch}
        imageBusy={imageBusy}
        user={user}
        notifications={notifications}
        onMarkNotificationsRead={() => {
          if (user) allbuyApi.markNotificationsRead().then(refreshMe).catch(() => undefined);
        }}
        onOpenAiAssistant={() => {
          setAiMode('assistant');
          setAiOpen(true);
        }}
        onOpenSavingsCalc={() => setCalcOpen(true)}
      />

      <main className="flex-1 bg-[#FAFAFC]">
        {loadingCatalog && products.length === 0 ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
            <div className="h-72 rounded-3xl bg-slate-200/60 animate-pulse" />
          </div>
        ) : (
          <>
            {(route === 'home' || route === 'compare' || route === 'wishlist') && (
              <StorefrontPage
                lang={lang}
                categories={categories}
                platforms={platforms}
                products={products}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                searchQuery={searchQuery}
                universalResult={universalResult}
                imageResult={imageResult}
                searchingWeb={searchingWeb}
                onlyWishlist={route === 'wishlist'}
                onlyCompare={route === 'compare'}
                wishlistIds={wishlistIds}
                compareList={compareList}
                recentlyViewed={recentlyViewedProducts}
                onToggleWishlist={handleToggleWishlist}
                onToggleCompare={handleToggleCompare}
                onAddToBag={addToBag}
                onOpenDetail={handleOpenDetail}
                onBuyDirect={(p) =>
                  handleOpenPlatformLink(
                    p.offers[0]?.platformSlug || 'amazon',
                    p.cheapestStore,
                    p.cheapestUrl,
                    p.id
                  )
                }
                onOpenPlatformLink={handleOpenPlatformLink}
                onOpenRewardedAd={() => setRewardedOpen(true)}
                onOpenAiAssistant={(mode = 'assistant') => {
                  setAiMode(mode);
                  setAiOpen(true);
                }}
                onOpenCategoryPage={(cat) => {
                  setSelectedCategory(cat);
                  setRoute('category');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenGamingPage={() => {
                  setRoute('gaming');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenBrandPage={(brand) => {
                  setSelectedBrand(brand);
                  setRoute('brand');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenBrandsDirectory={() => {
                  setRoute('brands');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {route === 'brands' && (
              <BrandDirectoryPage
                products={products}
                platforms={platforms}
                onOpenBrandPage={(brand) => {
                  setSelectedBrand(brand);
                  setRoute('brand');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenGamingPage={() => {
                  setRoute('gaming');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAllProducts={() => {
                  setSelectedCategory('All');
                  setRoute('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {route === 'brand' && (
              <SingleBrandPage
                brandName={selectedBrand}
                products={products}
                platforms={platforms}
                lang={lang}
                wishlistIds={wishlistIds}
                compareList={compareList}
                onSelectBrandPage={(brand) => {
                  setSelectedBrand(brand);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onToggleWishlist={handleToggleWishlist}
                onToggleCompare={handleToggleCompare}
                onAddToBag={addToBag}
                onOpenDetail={handleOpenDetail}
                onBuyDirect={(p) =>
                  handleOpenPlatformLink(
                    p.offers[0]?.platformSlug || 'amazon',
                    p.cheapestStore,
                    p.cheapestUrl,
                    p.id
                  )
                }
                onOpenPlatformLink={handleOpenPlatformLink}
                onBackDirectory={() => {
                  setRoute('brands');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackAllProducts={() => {
                  setSelectedCategory('All');
                  setRoute('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {route === 'gaming' && (
              <GamingPage
                lang={lang}
                products={products}
                platforms={platforms}
                wishlistIds={wishlistIds}
                compareList={compareList}
                onToggleWishlist={handleToggleWishlist}
                onToggleCompare={handleToggleCompare}
                onAddToBag={addToBag}
                onOpenDetail={handleOpenDetail}
                onBuyDirect={(p) =>
                  handleOpenPlatformLink(
                    p.offers[0]?.platformSlug || 'amazon',
                    p.cheapestStore,
                    p.cheapestUrl,
                    p.id
                  )
                }
                onOpenPlatformLink={handleOpenPlatformLink}
                onBackAll={() => {
                  setSelectedCategory('All');
                  setRoute('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {route === 'categories' && (
              <CategoryDirectoryPage
                categories={categories}
                products={products}
                platforms={platforms}
                onOpenCategoryPage={(cat) => {
                  setSelectedCategory(cat);
                  setRoute('category');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenGamingPage={() => {
                  setRoute('gaming');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAllProducts={() => {
                  setSelectedCategory('All');
                  setRoute('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {route === 'category' && (
              <SingleCategoryPage
                categoryName={selectedCategory === 'All' ? categories[0] || 'Mobile Phones' : selectedCategory}
                categories={categories}
                products={products}
                platforms={platforms}
                lang={lang}
                wishlistIds={wishlistIds}
                compareList={compareList}
                onSelectCategoryPage={(cat) => {
                  setSelectedCategory(cat);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onToggleWishlist={handleToggleWishlist}
                onToggleCompare={handleToggleCompare}
                onAddToBag={addToBag}
                onOpenDetail={handleOpenDetail}
                onBuyDirect={(p) =>
                  handleOpenPlatformLink(
                    p.offers[0]?.platformSlug || 'amazon',
                    p.cheapestStore,
                    p.cheapestUrl,
                    p.id
                  )
                }
                onOpenPlatformLink={handleOpenPlatformLink}
                onBackDirectory={() => {
                  setRoute('categories');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackAllProducts={() => {
                  setSelectedCategory('All');
                  setRoute('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {route === 'product' && (
              <ProductDetailPage
                productId={selectedProductId}
                lang={lang}
                user={user}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onAddToBag={addToBag}
                onOpenDetail={handleOpenDetail}
                onOpenPlatformLink={handleOpenPlatformLink}
                onRequireSignIn={() => setRoute('account')}
                onAskAiSafety={() => {
                  setAiMode('safety');
                  setAiOpen(true);
                }}
                onBack={() => setRoute('home')}
              />
            )}

            {(route === 'account' || route === 'orders') && (
              <AccountAndOrdersPage
                user={user}
                lang={lang}
                priceAlerts={priceAlerts}
                bagItems={bag}
                onAuthSuccess={refreshMe}
                onLogout={async () => {
                  await allbuyApi.logout();
                  setUser(null);
                  setWishlistIds([]);
                  setPriceAlerts([]);
                  setNotifications([]);
                }}
                onClearBag={() => setBag([])}
              />
            )}

            {route === 'admin' && (
              <AdminDashboardPage
                categories={categories}
                products={products}
                onCatalogChanged={loadCatalog}
              />
            )}

            {route === 'privacy' && <PrivacyPolicyPage />}
            {route === 'terms' && <TermsPage />}
            {route === 'support' && (
              <SupportTicketPage
                onOpenChat={() => {
                  setAiMode('support');
                  setAiOpen(true);
                }}
              />
            )}
          </>
        )}
      </main>

      <StoreFooter
        onNavigate={(r) => {
          setRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectCategory={setSelectedCategory}
        onOpenSupport={() => {
          setAiMode('support');
          setAiOpen(true);
        }}
      />

      <MobileBottomNav
        route={route}
        onNavigate={(r) => {
          if (r === 'home') {
            setSelectedCategory('All');
          }
          setRoute(r);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
      />

      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={bag}
        onUpdateQty={(pid, delta) =>
          setBag((prev) =>
            prev
              .map((i) => (i.product.id === pid ? { ...i, quantity: i.quantity + delta } : i))
              .filter((i) => i.quantity > 0)
          )
        }
        onRemove={(pid) => setBag((prev) => prev.filter((i) => i.product.id !== pid))}
        onBuyStoreLink={(item) =>
          handleOpenPlatformLink(
            item.product.offers[0]?.platformSlug || 'amazon',
            item.product.cheapestStore,
            item.product.cheapestUrl,
            item.product.id
          )
        }
        onTrackInOrders={() => setRoute('orders')}
      />

      <RewardedVideoModal
        open={rewardedOpen}
        onClose={() => setRewardedOpen(false)}
        isSignedIn={Boolean(user)}
        onRewardClaimed={() => {
          if (user) refreshMe();
        }}
      />

      <SaveMoneyCalculatorModal open={calcOpen} onClose={() => setCalcOpen(false)} />

      <AiShoppingWidget
        open={aiOpen}
        initialMode={aiMode}
        lang={lang}
        onClose={() => setAiOpen(false)}
        products={products}
        onSelectProduct={handleOpenDetail}
        onAddToBag={addToBag}
      />
    </div>
  );
}
