export type AppLang = 'en' | 'hi';

export interface PlatformOffer {
  id: number;
  platformSlug: string;
  platformName: string;
  price: number;
  mrp: number;
  deliveryCharge: number;
  deliveryEta: string;
  offerNote: string;
  sellerName: string;
  inStock: boolean;
  affiliateUrl: string;
}

export interface PriceHistoryPoint {
  recorded_label: string;
  lowest_price: number;
}

export interface AllbuyProduct {
  id: number;
  sku: string;
  title: string;
  brand: string;
  category: string;
  description: string;
  specs: Record<string, string>;
  imageUrl: string;
  isTrending: boolean;
  isBestDeal: boolean;
  isSponsored: boolean;
  ratingAvg: number;
  reviewCount: number;
  lowestPrice: number;
  mrp: number;
  cheapestStore: string;
  cheapestUrl: string;
  offers: PlatformOffer[];
  priceHistory: PriceHistoryPoint[];
}

export interface PlatformSource {
  id: number;
  slug: string;
  name: string;
  domain: string;
  search_url_template?: string;
  affiliate_tag?: string;
  delivery_note: string;
  active: number;
}

export interface PlatformSearchLink {
  slug: string;
  name: string;
  domain: string;
  deliveryNote: string;
  url: string;
}

export interface UniversalSearchResult {
  query: string;
  catalogMatches: AllbuyProduct[];
  platformSearchLinks: PlatformSearchLink[];
  webDiscovery: {
    summary: string;
    groundedSources: Array<{ title: string; uri: string }>;
  } | null;
  webError: string;
}

export interface ImageSearchResult {
  identified: {
    productName: string;
    brand: string;
    category: string;
    searchQuery: string;
    summary: string;
  };
  platformSearchLinks: PlatformSearchLink[];
}

export interface AllbuyUser {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  preferredLang: AppLang;
  rewardPoints: number;
  createdAt: string;
}

export interface PriceAlert {
  id: number;
  product_id: number;
  target_price: number;
  status: string;
  title: string;
  image_url: string;
}

export interface UserNotification {
  id: number;
  title: string;
  body: string;
  is_read: number;
  created_at: string;
}

export interface ProductReview {
  id: number;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface BagItem {
  product: AllbuyProduct;
  quantity: number;
}

export interface TrackedOrder {
  id: number;
  order_number: string;
  platform_name: string;
  items_json: string;
  total_amount: number;
  external_tracking_id: string;
  status: string;
  note: string;
  created_at: string;
}

export interface AdminOverview {
  performance: {
    uptimeSec: number;
    totalSearches: number;
    totalAffiliateClicks: number;
    totalUsers: number;
  };
  sources: PlatformSource[];
  categories: Array<{ id: number; name: string; active: number }>;
  users: Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    preferred_lang: string;
    reward_points: number;
    created_at: string;
  }>;
  topSearches: Array<{
    query: string;
    search_mode: string;
    count: number;
    last_seen: string;
  }>;
  affiliateClicks: Array<{ platform_slug: string; clicks: number }>;
  adStats: Array<{ event_type: string; count: number }>;
  supportMessages: Array<{
    id: number;
    name: string;
    email: string;
    message: string;
    created_at: string;
  }>;
}

let memoryToken: string | null = null;
let memoryAdminToken: string | null = null;

export function setAuthToken(t: string | null): void {
  memoryToken = t;
}

export function setAdminToken(t: string | null): void {
  memoryAdminToken = t;
}

export function hasAdminToken(): boolean {
  return Boolean(memoryAdminToken);
}

export function formatINR(amount: number): string {
  return `₹${Math.round(Number(amount || 0)).toLocaleString('en-IN')}`;
}

export function calcDiscountPct(price: number, mrp: number): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  opts?: { useAdmin?: boolean }
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (memoryToken) headers.set('Authorization', `Bearer ${memoryToken}`);
  if (opts?.useAdmin && memoryAdminToken) headers.set('X-Admin-Token', memoryAdminToken);

  const res = await fetch(path, { ...options, headers, credentials: 'include' });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const allbuyApi = {
  fetchStorefront: () =>
    apiRequest<{
      categories: string[];
      platforms: PlatformSource[];
      products: AllbuyProduct[];
    }>('/api/storefront'),

  fetchProductDetail: (id: number) =>
    apiRequest<{
      product: AllbuyProduct;
      reviews: ProductReview[];
      related: AllbuyProduct[];
    }>(`/api/products/${id}`),

  submitReview: (productId: number, rating: number, comment: string) =>
    apiRequest<{ submitted: boolean }>(`/api/products/${productId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  universalSearch: (payload: {
    query: string;
    mode: 'text' | 'voice' | 'image' | 'ai';
    category: string;
    language: AppLang;
    includeWebGrounding: boolean;
  }) =>
    apiRequest<UniversalSearchResult>('/api/search/universal', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  imageSearch: (imageDataUrl: string, language: AppLang) =>
    apiRequest<ImageSearchResult>('/api/search/image', {
      method: 'POST',
      body: JSON.stringify({ imageDataUrl, language }),
    }),

  askAssistant: (payload: {
    query: string;
    mode: 'assistant' | 'compare' | 'safety' | 'support';
    language: AppLang;
    history?: Array<{ role: 'user' | 'model'; content: string }>;
  }) =>
    apiRequest<{
      reply: string;
      recommendedProductIds: number[];
      safetyVerdict: string;
      suggestedFollowUps: string[];
    }>('/api/ai/assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  trackAffiliateClick: (payload: {
    platformSlug: string;
    productId?: number;
    queryContext?: string;
    url: string;
  }) =>
    apiRequest<{ recorded: boolean; targetUrl: string }>('/api/affiliate/click', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: async (payload: {
    name: string;
    email: string;
    password: string;
    preferredLang: AppLang;
  }) => {
    const res = await apiRequest<{ token: string; user: AllbuyUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  login: async (payload: { email: string; password: string }) => {
    const res = await apiRequest<{ token: string; user: AllbuyUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  logout: async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },

  fetchMe: () =>
    apiRequest<{
      user: AllbuyUser;
      wishlistIds: number[];
      priceAlerts: PriceAlert[];
      notifications: UserNotification[];
    }>('/api/auth/me'),

  toggleWishlist: (productId: number) =>
    apiRequest<{ wishlistIds: number[] }>(`/api/account/wishlist/${productId}`, { method: 'POST' }),

  createPriceAlert: (productId: number, targetPrice: number) =>
    apiRequest<{ created: boolean }>('/api/alerts/price-drop', {
      method: 'POST',
      body: JSON.stringify({ productId, targetPrice }),
    }),

  markNotificationsRead: () =>
    apiRequest<{ ok: boolean }>('/api/account/notifications/read', { method: 'POST' }),

  trackExternalOrder: (payload: {
    platformName: string;
    externalTrackingId: string;
    items: Array<{ title: string; price: number; quantity: number }>;
    totalAmount: number;
  }) =>
    apiRequest<{ orderNumber: string }>('/api/orders/track', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  fetchMyOrders: () => apiRequest<{ orders: TrackedOrder[] }>('/api/orders/my'),

  recordAdEvent: (placementId: string, eventType: 'impression' | 'click' | 'rewarded_complete') =>
    apiRequest<{ recorded: boolean; rewardGranted: number }>('/api/ads/event', {
      method: 'POST',
      body: JSON.stringify({ placementId, eventType }),
    }),

  submitSupportTicket: (payload: { name: string; email: string; message: string }) =>
    apiRequest<{ submitted: boolean }>('/api/support/ticket', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin
  fetchAdminStatus: () =>
    apiRequest<{ isConfigured: boolean; mode: 'env' | 'claimed' | 'unclaimed' }>('/api/admin/status'),

  claimAdminPasscode: async (passcode: string) => {
    const res = await apiRequest<{ adminToken: string }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    setAdminToken(res.adminToken);
    return res;
  },

  loginAdminPasscode: async (passcode: string) => {
    const res = await apiRequest<{ adminToken: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
    setAdminToken(res.adminToken);
    return res;
  },

  fetchAdminOverview: () =>
    apiRequest<AdminOverview>('/api/admin/overview', {}, { useAdmin: true }),

  updateAdminSource: (id: number, payload: { active?: boolean; affiliateTag?: string }) =>
    apiRequest<{ updated: boolean }>(
      `/api/admin/sources/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      { useAdmin: true }
    ),

  createAdminCategory: (name: string) =>
    apiRequest<{ created: boolean }>(
      '/api/admin/categories',
      { method: 'POST', body: JSON.stringify({ name }) },
      { useAdmin: true }
    ),

  toggleAdminCategory: (id: number, active: boolean) =>
    apiRequest<{ updated: boolean }>(
      `/api/admin/categories/${id}`,
      { method: 'PATCH', body: JSON.stringify({ active }) },
      { useAdmin: true }
    ),

  createAdminProduct: (payload: {
    title: string;
    brand: string;
    category: string;
    description: string;
    imageUrl: string;
    platformName: string;
    price: number;
    mrp: number;
    affiliateUrl: string;
    isSponsored: boolean;
  }) =>
    apiRequest<{ id: number }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      { useAdmin: true }
    ),

  updateAdminProduct: (id: number, payload: { price?: number; isSponsored?: boolean }) =>
    apiRequest<{ updated: boolean }>(
      `/api/admin/products/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      { useAdmin: true }
    ),

  deleteAdminProduct: (id: number) =>
    apiRequest<{ deleted: boolean }>(
      `/api/admin/products/${id}`,
      { method: 'DELETE' },
      { useAdmin: true }
    ),

  adjustAdminUserPoints: (id: number, pointsDelta: number) =>
    apiRequest<{ updated: boolean }>(
      `/api/admin/users/${id}`,
      { method: 'PATCH', body: JSON.stringify({ pointsDelta }) },
      { useAdmin: true }
    ),
};
