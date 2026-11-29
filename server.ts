import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  ALLBUY_CATEGORIES,
  db,
  formatUser,
  initAllbuyDatabase,
  type DbUserRow,
} from './server/allbuyDb.ts';
import {
  identifyProductFromImage,
  runAllbuyAssistant,
  runUniversalWebSearch,
  type CatalogSummary,
} from './server/allbuyAi.ts';

initAllbuyDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'allbuy_session';
const SERVER_START_MS = Date.now();

app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

interface AuthPayload {
  userId: number;
  email: string;
  role: 'customer' | 'admin';
  isAdminSession?: boolean;
}

interface AuthenticatedRequest extends Request {
  auth?: AuthPayload;
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.cookie;
  if (!raw) return {};
  const out: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function extractToken(req: Request): { token: string | null; viaCookie: boolean } {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return { token: header.slice(7).trim(), viaCookie: false };
  }
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

function verifyMutationOrigin(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const { token } = extractToken(req);
  if (token) {
    try {
      req.auth = jwt.verify(token, JWT_SECRET) as AuthPayload;
    } catch {
      req.auth = undefined;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (viaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !verifyMutationOrigin(req)) {
    res.status(403).json({ error: 'Origin verification failed.' });
    return;
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    const row = db
      .prepare(`SELECT id, email, role FROM users WHERE id = ?`)
      .get(decoded.userId) as { id: number; email: string; role: 'customer' | 'admin' } | undefined;
    if (!row) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    req.auth = {
      userId: row.id,
      email: row.email,
      role: row.role,
      isAdminSession: decoded.isAdminSession,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const headerToken = req.headers['x-admin-token'] as string | undefined;
  if (headerToken) {
    try {
      const decoded = jwt.verify(headerToken, JWT_SECRET) as AuthPayload;
      if (decoded.isAdminSession) {
        req.auth = decoded;
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  requireAuth(req, res, () => {
    if (req.auth?.role === 'admin' || req.auth?.isAdminSession) {
      next();
    } else {
      res.status(403).json({ error: 'Admin access required.' });
    }
  });
}

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '14d' });
}

function setSessionCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=1209600`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
  );
}

function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    // invalid
  }
  return '/src/assets/images/prod_electronics_audio_1795851711442.jpg';
}

function sanitizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    // invalid
  }
  return '';
}

function buildStoreProducts(rows: Array<Record<string, unknown>>) {
  const offersStmt = db.prepare(
    `SELECT * FROM platform_offers WHERE product_id = ? ORDER BY (price + delivery_charge) ASC`
  );
  const histStmt = db.prepare(`SELECT recorded_label, lowest_price FROM price_history WHERE product_id = ? ORDER BY id ASC`);

  return rows.map((p) => {
    const offers = offersStmt.all(Number(p.id)) as Array<Record<string, unknown>>;
    const history = histStmt.all(Number(p.id)) as Array<{ recorded_label: string; lowest_price: number }>;
    const best = offers[0];
    return {
      id: Number(p.id),
      sku: String(p.sku),
      title: String(p.title),
      brand: String(p.brand),
      category: String(p.category),
      description: String(p.description),
      specs: JSON.parse(String(p.specs_json || '{}')) as Record<string, string>,
      imageUrl: String(p.image_url),
      isTrending: Boolean(p.is_trending),
      isBestDeal: Boolean(p.is_best_deal),
      isSponsored: Boolean(p.is_sponsored),
      ratingAvg: Number(p.rating_avg || 4.5),
      reviewCount: Number(p.review_count || 0),
      lowestPrice: best ? Number(best.price) : 0,
      mrp: best ? Number(best.mrp) : 0,
      cheapestStore: best ? String(best.platform_name) : 'Amazon',
      cheapestUrl: best ? String(best.affiliate_url) : '',
      offers: offers.map((o) => ({
        id: Number(o.id),
        platformSlug: String(o.platform_slug),
        platformName: String(o.platform_name),
        price: Number(o.price),
        mrp: Number(o.mrp),
        deliveryCharge: Number(o.delivery_charge || 0),
        deliveryEta: String(o.delivery_eta || '2-3 days'),
        offerNote: String(o.offer_note || ''),
        sellerName: String(o.seller_name || 'Authorized Store'),
        inStock: Boolean(o.in_stock),
        affiliateUrl: String(o.affiliate_url),
      })),
      priceHistory: history,
    };
  });
}

function buildDirectStoreSearchLinks(query: string) {
  const sources = db
    .prepare(`SELECT slug, name, domain, search_url_template, affiliate_tag, delivery_note FROM platform_sources WHERE active = 1 ORDER BY id ASC`)
    .all() as Array<{
    slug: string;
    name: string;
    domain: string;
    search_url_template: string;
    affiliate_tag: string;
    delivery_note: string;
  }>;

  const qEncoded = encodeURIComponent(query.trim());
  const qDash = encodeURIComponent(query.trim().toLowerCase().replace(/\s+/g, '-'));

  return sources.map((s) => ({
    slug: s.slug,
    name: s.name,
    domain: s.domain,
    deliveryNote: s.delivery_note,
    url: s.search_url_template
      .replace('{query}', qEncoded)
      .replace('{query_dash}', qDash)
      .replace('{tag}', encodeURIComponent(s.affiliate_tag || 'allbuy')),
  }));
}

app.get('/api/health', (_req, res) => {
  const t0 = Date.now();
  const catCount = (db.prepare(`SELECT COUNT(*) as cnt FROM categories WHERE active = 1`).get() as { cnt: number }).cnt;
  const prodCount = (db.prepare(`SELECT COUNT(*) as cnt FROM products`).get() as { cnt: number }).cnt;
  const srcCount = (db.prepare(`SELECT COUNT(*) as cnt FROM platform_sources WHERE active = 1`).get() as { cnt: number }).cnt;
  res.json({
    status: 'ok',
    service: 'allbuy',
    uptimeSec: Math.round((Date.now() - SERVER_START_MS) / 1000),
    dbLatencyMs: Date.now() - t0,
    categories: catCount,
    products: prodCount,
    platforms: srcCount,
  });
});

// Storefront catalog, 18 categories, and authorized platform connectors
app.get('/api/storefront', (_req, res) => {
  const categories = (
    db.prepare(`SELECT name FROM categories WHERE active = 1 ORDER BY id ASC`).all() as Array<{ name: string }>
  ).map((c) => c.name);
  const platforms = db
    .prepare(`SELECT id, slug, name, domain, delivery_note, active FROM platform_sources WHERE active = 1 ORDER BY id ASC`)
    .all();
  const rows = db
    .prepare(`SELECT * FROM products ORDER BY is_sponsored DESC, is_trending DESC, id DESC`)
    .all() as Array<Record<string, unknown>>;

  res.json({
    categories: categories.length ? categories : [...ALLBUY_CATEGORIES],
    platforms,
    products: buildStoreProducts(rows),
  });
});

// Product detail with multi-store comparison, price history, reviews & related items
app.get('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const [product] = buildStoreProducts([row]);
  const reviews = db
    .prepare(`SELECT id, author_name, rating, comment, created_at FROM reviews WHERE product_id = ? ORDER BY id DESC LIMIT 30`)
    .all(id);
  const relatedRows = db
    .prepare(`SELECT * FROM products WHERE category = ? AND id != ? LIMIT 3`)
    .all(String(row.category), id) as Array<Record<string, unknown>>;

  res.json({
    product,
    reviews,
    related: buildStoreProducts(relatedRows),
  });
});

app.post('/api/products/:id/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
  const productId = Number(req.params.id);
  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating || 5))));
  const comment = String(req.body?.comment || '').trim();
  if (comment.length < 4) {
    res.status(400).json({ error: 'Please write at least 4 characters for your review.' });
    return;
  }
  const user = db.prepare(`SELECT name FROM users WHERE id = ?`).get(req.auth!.userId) as { name: string } | undefined;
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  db.prepare(`INSERT INTO reviews (product_id, user_id, author_name, rating, comment) VALUES (?, ?, ?, ?, ?)`).run(
    productId,
    req.auth!.userId,
    user.name,
    rating,
    comment.slice(0, 800)
  );
  const agg = db
    .prepare(`SELECT AVG(rating) as avgRating, COUNT(*) as cnt FROM reviews WHERE product_id = ?`)
    .get(productId) as { avgRating: number; cnt: number };
  db.prepare(`UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?`).run(
    Number((agg.avgRating || 4.6).toFixed(1)),
    agg.cnt,
    productId
  );
  res.status(201).json({ submitted: true });
});

// Universal Product Search (text, voice, or AI smart search + live Google Search Grounding across platforms)
app.post('/api/search/universal', async (req, res) => {
  const query = String(req.body?.query || '').trim();
  const mode = ['text', 'voice', 'image', 'ai'].includes(String(req.body?.mode))
    ? String(req.body.mode)
    : 'text';
  const category = String(req.body?.category || 'All').trim();
  const language = req.body?.language === 'hi' ? 'hi' : 'en';
  const includeWebGrounding = Boolean(req.body?.includeWebGrounding);

  if (!query) {
    res.status(400).json({ error: 'Please enter a product name or keyword to search.' });
    return;
  }

  const allRows = db.prepare(`SELECT * FROM products ORDER BY is_trending DESC, id DESC`).all() as Array<
    Record<string, unknown>
  >;
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 1);

  const matchedRows = allRows.filter((row) => {
    if (category !== 'All' && String(row.category) !== category) return false;
    const hay = `${row.title} ${row.brand} ${row.category} ${row.description}`.toLowerCase();
    return terms.length === 0 ? true : terms.some((t) => hay.includes(t));
  });

  const catalogMatches = buildStoreProducts(matchedRows);
  const platformSearchLinks = buildDirectStoreSearchLinks(query);

  db.prepare(
    `INSERT INTO search_analytics (query, search_mode, category_filter, results_count) VALUES (?, ?, ?, ?)`
  ).run(query.slice(0, 120), mode, category, catalogMatches.length);

  let webDiscovery: { summary: string; groundedSources: Array<{ title: string; uri: string }> } | null = null;
  let webError = '';

  if (includeWebGrounding) {
    try {
      const activeStores = platformSearchLinks.map((p) => p.name);
      webDiscovery = await runUniversalWebSearch({ query, language, activeStores });
    } catch (err) {
      webError = err instanceof Error ? err.message : 'Live web search unavailable.';
    }
  }

  res.json({
    query,
    catalogMatches,
    platformSearchLinks,
    webDiscovery,
    webError,
  });
});

// Visual Image Search (upload photo -> Gemini Vision identifies product -> returns search matches)
app.post('/api/search/image', async (req, res) => {
  try {
    const dataUrl = String(req.body?.imageDataUrl || '').trim();
    const language = req.body?.language === 'hi' ? 'hi' : 'en';
    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPG, or WebP product photo.' });
      return;
    }
    const identified = await identifyProductFromImage({
      mimeType: match[1],
      base64Data: match[2],
      language,
    });

    const platformSearchLinks = buildDirectStoreSearchLinks(identified.searchQuery);
    db.prepare(
      `INSERT INTO search_analytics (query, search_mode, category_filter, results_count) VALUES (?, 'image', ?, ?)`
    ).run(identified.searchQuery.slice(0, 120), identified.category, platformSearchLinks.length);

    res.json({
      identified,
      platformSearchLinks,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Image search is temporarily unavailable.',
    });
  }
});

// AI Shopping Assistant (recommend, compare 2+ products, explain specs, seller trust check, support)
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const query = String(req.body?.query || '').trim();
    const mode = ['assistant', 'compare', 'safety', 'support'].includes(String(req.body?.mode))
      ? (String(req.body?.mode) as 'assistant' | 'compare' | 'safety' | 'support')
      : 'assistant';
    const language = req.body?.language === 'hi' ? 'hi' : 'en';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    if (!query) {
      res.status(400).json({ error: 'Please enter a question for ALLBUY Assistant.' });
      return;
    }

    const rows = db.prepare(`SELECT * FROM products ORDER BY is_trending DESC LIMIT 30`).all() as Array<
      Record<string, unknown>
    >;
    const formatted = buildStoreProducts(rows);
    const catalog: CatalogSummary[] = formatted.map((p) => ({
      id: p.id,
      title: p.title,
      brand: p.brand,
      category: p.category,
      lowestPrice: p.lowestPrice,
      cheapestStore: p.cheapestStore,
      mrp: p.mrp,
    }));

    const result = await runAllbuyAssistant({ query, mode, language, catalog, history });
    res.json(result);
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'AI assistant unavailable.',
    });
  }
});

// Affiliate Outbound Click Tracking
app.post('/api/affiliate/click', (req, res) => {
  const platformSlug = String(req.body?.platformSlug || 'amazon').slice(0, 40);
  const productId = req.body?.productId ? Number(req.body.productId) : null;
  const queryContext = String(req.body?.queryContext || '').slice(0, 120);
  const targetUrl = sanitizeExternalUrl(String(req.body?.url || ''));

  db.prepare(
    `INSERT INTO affiliate_clicks (platform_slug, product_id, query_context) VALUES (?, ?, ?)`
  ).run(platformSlug, productId, queryContext);

  res.status(201).json({ recorded: true, targetUrl });
});

// Auth & User Account
app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const preferredLang = req.body?.preferredLang === 'hi' ? 'hi' : 'en';

  if (name.length < 2 || name.length > 60) {
    res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const exists = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
  if (exists) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, preferred_lang, reward_points)
       VALUES (?, ?, ?, 'customer', ?, 100)`
    )
    .run(name, email, hash, preferredLang);

  db.prepare(`INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)`).run(
    info.lastInsertRowid,
    'Welcome to ALLBUY',
    'Set Price Drop Alerts on any product and compare stores across India.'
  );

  const created = db.prepare(`SELECT * FROM users WHERE id = ?`).get(info.lastInsertRowid) as DbUserRow;
  const token = signToken({ userId: created.id, email: created.email, role: created.role });
  setSessionCookie(res, token);
  res.status(201).json({ token, user: formatUser(created) });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const row = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email) as DbUserRow | undefined;
  if (!row || !row.password_hash || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signToken({ userId: row.id, email: row.email, role: row.role });
  setSessionCookie(res, token);
  res.json({ token, user: formatUser(row) });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ loggedOut: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.auth!.userId) as DbUserRow | undefined;
  if (!row) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const wishlistIds = (
    db.prepare(`SELECT product_id FROM wishlist WHERE user_id = ?`).all(row.id) as Array<{ product_id: number }>
  ).map((w) => w.product_id);
  const priceAlerts = db
    .prepare(
      `SELECT pa.id, pa.product_id, pa.target_price, pa.status, p.title, p.image_url
       FROM price_alerts pa JOIN products p ON pa.product_id = p.id
       WHERE pa.user_id = ? ORDER BY pa.id DESC`
    )
    .all(row.id);
  const notifications = db
    .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 15`)
    .all(row.id);

  res.json({
    user: formatUser(row),
    wishlistIds,
    priceAlerts,
    notifications,
  });
});

app.post('/api/account/wishlist/:productId', requireAuth, (req: AuthenticatedRequest, res) => {
  const productId = Number(req.params.productId);
  const exists = db
    .prepare(`SELECT 1 FROM wishlist WHERE user_id = ? AND product_id = ?`)
    .get(req.auth!.userId, productId);
  if (exists) {
    db.prepare(`DELETE FROM wishlist WHERE user_id = ? AND product_id = ?`).run(req.auth!.userId, productId);
  } else {
    db.prepare(`INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)`).run(
      req.auth!.userId,
      productId
    );
  }
  const rows = db
    .prepare(`SELECT product_id FROM wishlist WHERE user_id = ?`)
    .all(req.auth!.userId) as Array<{ product_id: number }>;
  res.json({ wishlistIds: rows.map((r) => r.product_id) });
});

app.post('/api/alerts/price-drop', requireAuth, (req: AuthenticatedRequest, res) => {
  const productId = Number(req.body?.productId);
  const targetPrice = Math.max(1, Math.round(Number(req.body?.targetPrice || 0)));
  const prod = db.prepare(`SELECT title FROM products WHERE id = ?`).get(productId) as
    | { title: string }
    | undefined;
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  db.prepare(
    `INSERT INTO price_alerts (user_id, product_id, target_price, status) VALUES (?, ?, ?, 'Watching')`
  ).run(req.auth!.userId, productId, targetPrice);
  db.prepare(`INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)`).run(
    req.auth!.userId,
    `Price Alert Set: ${prod.title}`,
    `We will notify you immediately when the lowest price reaches ₹${targetPrice.toLocaleString('en-IN')}.`
  );
  res.status(201).json({ created: true });
});

app.post('/api/account/notifications/read', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(req.auth!.userId);
  res.json({ ok: true });
});

// Order Tracking & Shopping History
app.post('/api/orders/track', requireAuth, (req: AuthenticatedRequest, res) => {
  const platformName = String(req.body?.platformName || 'Amazon').trim();
  const externalTrackingId = String(req.body?.externalTrackingId || '').trim();
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const totalAmount = Math.max(0, Number(req.body?.totalAmount || 0));

  if (!items.length && !externalTrackingId) {
    res.status(400).json({ error: 'Add items or enter a store tracking ID.' });
    return;
  }

  const orderNumber = `AB-${Date.now().toString().slice(-6)}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  db.prepare(
    `INSERT INTO tracked_orders (order_number, user_id, platform_name, items_json, total_amount, external_tracking_id, status, note)
     VALUES (?, ?, ?, ?, ?, ?, 'In Transit', ?)`
  ).run(
    orderNumber,
    req.auth!.userId,
    platformName,
    JSON.stringify(items),
    totalAmount,
    externalTrackingId || `TRK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    `Order recorded via ${platformName}. Tracking updates active.`
  );

  db.prepare(`INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)`).run(
    req.auth!.userId,
    `Order ${orderNumber} Added`,
    `Tracking active for your ${platformName} purchase.`
  );

  res.status(201).json({ orderNumber });
});

app.get('/api/orders/my', requireAuth, (req: AuthenticatedRequest, res) => {
  const orders = db
    .prepare(`SELECT * FROM tracked_orders WHERE user_id = ? ORDER BY id DESC LIMIT 40`)
    .all(req.auth!.userId);
  res.json({ orders });
});

// AdMob & Customer Support
app.post('/api/ads/event', optionalAuth, (req: AuthenticatedRequest, res) => {
  const placementId = String(req.body?.placementId || 'banner').slice(0, 64);
  const eventType = String(req.body?.eventType || 'impression').slice(0, 32);
  let rewardGranted = 0;

  if (eventType === 'rewarded_complete' && req.auth?.userId) {
    rewardGranted = 50;
    db.prepare(`UPDATE users SET reward_points = reward_points + 50 WHERE id = ?`).run(req.auth.userId);
    db.prepare(`INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)`).run(
      req.auth.userId,
      'ALLBUY Reward Credited (+50 pts)',
      'Thanks for watching our verified partner spotlight.'
    );
  }
  db.prepare(`INSERT INTO ad_events (placement_id, event_type, reward_granted) VALUES (?, ?, ?)`).run(
    placementId,
    eventType,
    rewardGranted
  );
  res.status(201).json({ recorded: true, rewardGranted });
});

app.post('/api/support/ticket', optionalAuth, (req: AuthenticatedRequest, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const message = String(req.body?.message || '').trim();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    res.status(400).json({ error: 'Please provide valid name, email, and message.' });
    return;
  }
  db.prepare(`INSERT INTO support_messages (user_id, name, email, message) VALUES (?, ?, ?, ?)`).run(
    req.auth?.userId || null,
    name.slice(0, 80),
    email.slice(0, 120),
    message.slice(0, 2000)
  );
  res.status(201).json({ submitted: true });
});

// Admin Setup & Protected Management Panel
app.get('/api/admin/status', (_req, res) => {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const storedHash = db
    .prepare(`SELECT value FROM app_meta WHERE key = 'admin_passcode_hash'`)
    .get() as { value: string } | undefined;
  res.json({
    isConfigured: Boolean(envPass || storedHash?.value),
    mode: envPass ? 'env' : storedHash?.value ? 'claimed' : 'unclaimed',
  });
});

app.post('/api/admin/claim', (req, res) => {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    res.status(403).json({ error: 'Admin passcode is managed via environment configuration.' });
    return;
  }
  const existing = db.prepare(`SELECT value FROM app_meta WHERE key = 'admin_passcode_hash'`).get();
  if (existing) {
    res.status(409).json({ error: 'Admin passcode has already been claimed. Please sign in.' });
    return;
  }
  const passcode = String(req.body?.passcode || '');
  if (passcode.length < 6) {
    res.status(400).json({ error: 'Choose an admin passcode of at least 6 characters.' });
    return;
  }
  const hash = bcrypt.hashSync(passcode, 10);
  db.prepare(`INSERT INTO app_meta (key, value) VALUES ('admin_passcode_hash', ?)`).run(hash);
  const adminToken = signToken({ userId: 0, email: 'admin@allbuy', role: 'admin', isAdminSession: true });
  res.status(201).json({ adminToken });
});

app.post('/api/admin/login', (req, res) => {
  const passcode = String(req.body?.passcode || '');
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    if (passcode !== envPass) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
  } else {
    const stored = db
      .prepare(`SELECT value FROM app_meta WHERE key = 'admin_passcode_hash'`)
      .get() as { value: string } | undefined;
    if (!stored || !bcrypt.compareSync(passcode, stored.value)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
  }
  const adminToken = signToken({ userId: 0, email: 'admin@allbuy', role: 'admin', isAdminSession: true });
  res.json({ adminToken });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const sources = db.prepare(`SELECT * FROM platform_sources ORDER BY id ASC`).all();
  const categories = db.prepare(`SELECT * FROM categories ORDER BY id ASC`).all();
  const users = db
    .prepare(`SELECT id, name, email, role, preferred_lang, reward_points, created_at FROM users ORDER BY id DESC LIMIT 100`)
    .all();
  const topSearches = db
    .prepare(
      `SELECT query, search_mode, COUNT(*) as count, MAX(created_at) as last_seen
       FROM search_analytics GROUP BY LOWER(query), search_mode ORDER BY count DESC, last_seen DESC LIMIT 25`
    )
    .all();
  const affiliateClicks = db
    .prepare(`SELECT platform_slug, COUNT(*) as clicks FROM affiliate_clicks GROUP BY platform_slug ORDER BY clicks DESC`)
    .all();
  const adStats = db
    .prepare(`SELECT event_type, COUNT(*) as count FROM ad_events GROUP BY event_type`)
    .all();
  const supportMessages = db
    .prepare(`SELECT id, name, email, message, created_at FROM support_messages ORDER BY id DESC LIMIT 30`)
    .all();

  const totalSearches = (db.prepare(`SELECT COUNT(*) as cnt FROM search_analytics`).get() as { cnt: number }).cnt;
  const totalClicks = (db.prepare(`SELECT COUNT(*) as cnt FROM affiliate_clicks`).get() as { cnt: number }).cnt;

  res.json({
    performance: {
      uptimeSec: Math.round((Date.now() - SERVER_START_MS) / 1000),
      totalSearches,
      totalAffiliateClicks: totalClicks,
      totalUsers: users.length,
    },
    sources,
    categories,
    users,
    topSearches,
    affiliateClicks,
    adStats,
    supportMessages,
  });
});

app.patch('/api/admin/sources/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM platform_sources WHERE id = ?`).get(id) as
    | { active: number; affiliate_tag: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Platform source not found.' });
    return;
  }
  const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : existing.active;
  const tag =
    req.body?.affiliateTag !== undefined ? String(req.body.affiliateTag).trim() : existing.affiliate_tag;
  db.prepare(`UPDATE platform_sources SET active = ?, affiliate_tag = ? WHERE id = ?`).run(active, tag, id);
  res.json({ updated: true });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2) {
    res.status(400).json({ error: 'Category name required.' });
    return;
  }
  db.prepare(`INSERT OR IGNORE INTO categories (name, active) VALUES (?, 1)`).run(name.slice(0, 60));
  res.status(201).json({ created: true });
});

app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const active = req.body?.active ? 1 : 0;
  db.prepare(`UPDATE categories SET active = ? WHERE id = ?`).run(active, id);
  res.json({ updated: true });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const title = String(req.body?.title || '').trim();
  const brand = String(req.body?.brand || '').trim();
  const category = String(req.body?.category || 'Electronics').trim();
  const description = String(req.body?.description || '').trim();
  const imageUrl = sanitizeImageUrl(String(req.body?.imageUrl || ''));
  const platformName = String(req.body?.platformName || 'Amazon').trim();
  const platformSlug = platformName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'amazon';
  const price = Number(req.body?.price || 0);
  const mrp = Number(req.body?.mrp || price);
  const affiliateUrl = sanitizeExternalUrl(String(req.body?.affiliateUrl || ''));
  const isSponsored = req.body?.isSponsored ? 1 : 0;

  if (!title || !brand || price <= 0 || !affiliateUrl) {
    res.status(400).json({ error: 'Title, brand, positive price, and valid affiliate store URL are required.' });
    return;
  }

  const sku = `AB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const info = db
    .prepare(
      `INSERT INTO products (sku, title, brand, category, description, specs_json, image_url, is_trending, is_best_deal, is_sponsored)
       VALUES (?, ?, ?, ?, ?, '{}', ?, 1, 1, ?)`
    )
    .run(sku, title, brand, category, description || title, imageUrl, isSponsored);

  const pid = Number(info.lastInsertRowid);
  db.prepare(
    `INSERT INTO platform_offers (product_id, platform_slug, platform_name, price, mrp, delivery_charge, offer_note, affiliate_url)
     VALUES (?, ?, ?, ?, ?, 0, 'Verified Admin Listing', ?)`
  ).run(pid, platformSlug, platformName, price, Math.max(price, mrp), affiliateUrl);

  db.prepare(`INSERT INTO price_history (product_id, recorded_label, lowest_price) VALUES (?, 'Today', ?)`).run(
    pid,
    price
  );

  res.status(201).json({ id: pid });
});

app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const isSponsored = req.body?.isSponsored !== undefined ? (req.body.isSponsored ? 1 : 0) : undefined;
  const price = req.body?.price !== undefined ? Number(req.body.price) : undefined;
  if (isSponsored !== undefined) {
    db.prepare(`UPDATE products SET is_sponsored = ? WHERE id = ?`).run(isSponsored, id);
  }
  if (price !== undefined && price > 0) {
    db.prepare(`UPDATE platform_offers SET price = ? WHERE id = (SELECT id FROM platform_offers WHERE product_id = ? ORDER BY price ASC LIMIT 1)`).run(
      price,
      id
    );
  }
  res.json({ updated: true });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  db.prepare(`DELETE FROM products WHERE id = ?`).run(Number(req.params.id));
  res.json({ deleted: true });
});

app.patch('/api/admin/users/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const delta = Number(req.body?.pointsDelta || 0);
  db.prepare(`UPDATE users SET reward_points = MAX(0, reward_points + ?) WHERE id = ?`).run(Math.round(delta), id);
  res.json({ updated: true });
});

async function startServer() {
  const server = http.createServer(app);
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isTsxRuntime = process.execArgv.some((arg) => arg.includes('tsx'));
  const useProductionBuild =
    process.env.NODE_ENV === 'production' || (!isTsxRuntime && fs.existsSync(distIndex));

  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && (req.path === '/' || req.headers.accept?.includes('text/html'))) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    next();
  });

  if (!useProductionBuild) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (!fs.existsSync(distIndex)) {
        res.status(503).send('Build output missing. Run "npm run build" before starting.');
        return;
      }
      res.sendFile(distIndex);
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ALLBUY server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
