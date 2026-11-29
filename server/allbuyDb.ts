import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'allbuy.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export const ALLBUY_CATEGORIES = [
  'Mobile Phones',
  'Electronics',
  'Fashion & Clothing',
  'Shoes & Sneakers',
  'Beauty & Cosmetics',
  'Home & Kitchen',
  'Furniture',
  'Grocery',
  'Books & Education',
  'Toys & Games',
  'Sports & Fitness',
  'Computers & Laptops',
  'Watches & Accessories',
  'Baby Products',
  'Automotive Products',
  'Health & Personal Care',
  'Travel Accessories',
  'Pet Supplies',
] as const;

export interface DbUserRow {
  id: number;
  name: string;
  email: string;
  password_hash?: string;
  role: 'customer' | 'admin';
  preferred_lang: 'en' | 'hi';
  reward_points: number;
  created_at: string;
}

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  preferredLang: 'en' | 'hi';
  rewardPoints: number;
  createdAt: string;
}

export function formatUser(row: DbUserRow): SafeUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    preferredLang: row.preferred_lang === 'hi' ? 'hi' : 'en',
    rewardPoints: Number(row.reward_points || 0),
    createdAt: row.created_at,
  };
}

export function initAllbuyDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      preferred_lang TEXT NOT NULL DEFAULT 'en',
      reward_points INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS platform_sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      domain TEXT NOT NULL,
      search_url_template TEXT NOT NULL,
      affiliate_tag TEXT NOT NULL DEFAULT '',
      delivery_note TEXT NOT NULL DEFAULT 'Standard delivery',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      specs_json TEXT NOT NULL DEFAULT '{}',
      image_url TEXT NOT NULL,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_best_deal INTEGER NOT NULL DEFAULT 0,
      is_sponsored INTEGER NOT NULL DEFAULT 0,
      rating_avg REAL NOT NULL DEFAULT 4.5,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS platform_offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      platform_slug TEXT NOT NULL,
      platform_name TEXT NOT NULL,
      price REAL NOT NULL,
      mrp REAL NOT NULL,
      delivery_charge REAL NOT NULL DEFAULT 0,
      delivery_eta TEXT NOT NULL DEFAULT '2-3 days',
      offer_note TEXT NOT NULL DEFAULT '',
      seller_name TEXT NOT NULL DEFAULT 'Authorized Brand Store',
      in_stock INTEGER NOT NULL DEFAULT 1,
      affiliate_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      recorded_label TEXT NOT NULL,
      lowest_price REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS price_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      target_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Watching',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tracked_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      platform_name TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total_amount REAL NOT NULL,
      external_tracking_id TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Confirmed',
      note TEXT NOT NULL DEFAULT 'Synced with store partner',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS search_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      query TEXT NOT NULL,
      search_mode TEXT NOT NULL DEFAULT 'text',
      category_filter TEXT NOT NULL DEFAULT 'All',
      results_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS affiliate_clicks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform_slug TEXT NOT NULL,
      product_id INTEGER,
      query_context TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ad_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      placement_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      reward_granted INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS support_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedAllbuyData();
}

function seedAllbuyData(): void {
  const catCount = (db.prepare(`SELECT COUNT(*) as cnt FROM categories`).get() as { cnt: number }).cnt;
  if (catCount === 0) {
    const insertCat = db.prepare(`INSERT OR IGNORE INTO categories (name, active) VALUES (?, 1)`);
    for (const c of ALLBUY_CATEGORIES) {
      insertCat.run(c);
    }
  }

  const srcCount = (db.prepare(`SELECT COUNT(*) as cnt FROM platform_sources`).get() as { cnt: number }).cnt;
  if (srcCount === 0) {
    const insertSrc = db.prepare(
      `INSERT INTO platform_sources (slug, name, domain, search_url_template, affiliate_tag, delivery_note, active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    );
    const platforms = [
      [
        'amazon',
        'Amazon',
        'amazon.in',
        'https://www.amazon.in/s?k={query}&tag={tag}',
        process.env.AMAZON_AFFILIATE_TAG?.trim() || 'allbuy-21',
        'Free Prime delivery above ₹499',
      ],
      [
        'flipkart',
        'Flipkart',
        'flipkart.com',
        'https://www.flipkart.com/search?q={query}&affid={tag}',
        process.env.FLIPKART_AFFILIATE_ID?.trim() || 'allbuy',
        'Free delivery on Flipkart Assured items',
      ],
      [
        'myntra',
        'Myntra',
        'myntra.com',
        'https://www.myntra.com/{query_dash}?utm_source={tag}',
        'allbuy_partner',
        'Free shipping on orders above ₹799',
      ],
      [
        'ajio',
        'Ajio',
        'ajio.com',
        'https://www.ajio.com/search/?text={query}&utm_source={tag}',
        'allbuy_partner',
        'Free delivery above ₹999',
      ],
      [
        'meesho',
        'Meesho',
        'meesho.com',
        'https://www.meesho.com/search?q={query}',
        'allbuy_partner',
        'Free delivery across most listings',
      ],
      [
        'croma',
        'Croma',
        'croma.com',
        'https://www.croma.com/searchB?q={query}%3Arelevance',
        'allbuy_croma',
        'Express store pickup & delivery',
      ],
      [
        'reliance',
        'Reliance Digital',
        'reliancedigital.in',
        'https://www.reliancedigital.in/search?q={query}:relevance',
        'allbuy_rd',
        'Quick 3-hour local dispatch on electronics',
      ],
      [
        'tatacliq',
        'Tata CLiQ',
        'tatacliq.com',
        'https://www.tatacliq.com/search/?searchCategory=all&text={query}',
        'allbuy_cliq',
        '100% authentic brand warranty',
      ],
    ];
    for (const p of platforms) {
      insertSrc.run(...p);
    }
  }

  const seededVer = db
    .prepare(`SELECT value FROM app_meta WHERE key = 'catalog_seed_version'`)
    .get() as { value: string } | undefined;
  if (seededVer?.value !== 'v3_all21') {
    const products = [
      {
        sku: 'AB-MOB-01',
        title: 'Apple iPhone 15 (128GB) – Black',
        brand: 'Apple',
        category: 'Mobile Phones',
        description:
          '6.1-inch Super Retina XDR OLED display, A16 Bionic chip, 48MP main camera, USB-C connectivity, and Ceramic Shield glass.',
        specs: { Display: '6.1" OLED', Processor: 'A16 Bionic', Camera: '48MP + 12MP', Port: 'USB-C' },
        image: '/src/assets/images/prod_mobile_flagship_1795851711650.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['flipkart', 'Flipkart', 58999, 69900, 0, '1-2 days', 'Extra ₹2,000 bank cashback', 'SuperComNet', 'https://www.flipkart.com/search?q=Apple+iPhone+15+128GB'],
          ['amazon', 'Amazon', 59900, 69900, 0, '1 day', 'No Cost EMI available', 'Appario Retail', 'https://www.amazon.in/s?k=Apple+iPhone+15+128GB'],
          ['croma', 'Croma', 60990, 69900, 0, 'Same-day pickup', 'Extended AppleCare option', 'Croma Official', 'https://www.croma.com/searchB?q=iPhone+15'],
          ['reliance', 'Reliance Digital', 61290, 69900, 0, '2 days', 'HDFC Card instant discount', 'Reliance Retail', 'https://www.reliancedigital.in/search?q=iPhone+15'],
        ],
        history: [
          ['Jul', 65900],
          ['Aug', 64499],
          ['Sep', 61999],
          ['Oct', 59999],
          ['Nov', 58999],
        ],
      },
      {
        sku: 'AB-LAP-02',
        title: 'Apple MacBook Air M2 (13.6", 8GB RAM, 256GB SSD)',
        brand: 'Apple',
        category: 'Computers & Laptops',
        description:
          'Fanless ultra-thin aluminum ultrabook powered by Apple M2 8-core CPU, 18-hour battery life, MagSafe 3 charging, and 1080p FaceTime HD camera.',
        specs: { Chip: 'Apple M2', Memory: '8GB Unified', Storage: '256GB SSD', Battery: 'Up to 18 hrs' },
        image: '/src/assets/images/prod_laptop_ultrabook_1795869524029.jpg',
        trending: 1,
        deal: 1,
        sponsored: 1,
        rating: 4.9,
        offers: [
          ['amazon', 'Amazon', 73990, 99900, 0, '2 days', 'Student & Bank ₹5,000 off', 'Clicktech Retail', 'https://www.amazon.in/s?k=MacBook+Air+M2'],
          ['flipkart', 'Flipkart', 74990, 99900, 0, '2-3 days', 'Exchange bonus up to ₹18,000', 'Treasure Haul', 'https://www.flipkart.com/search?q=MacBook+Air+M2'],
          ['croma', 'Croma', 76900, 99900, 0, 'Store pickup', '1-Year Apple India Warranty', 'Croma Official', 'https://www.croma.com/searchB?q=MacBook+Air+M2'],
          ['reliance', 'Reliance Digital', 77490, 99900, 0, '2 days', 'Instant 10% EMI cashback', 'Reliance Digital', 'https://www.reliancedigital.in/search?q=MacBook+Air+M2'],
        ],
        history: [
          ['Jul', 86900],
          ['Aug', 83990],
          ['Sep', 79990],
          ['Oct', 75990],
          ['Nov', 73990],
        ],
      },
      {
        sku: 'AB-ELE-03',
        title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
        brand: 'Sony',
        category: 'Electronics',
        description:
          'Industry-leading 8-microphone active noise cancellation, 30-hour battery life, multipoint Bluetooth 5.2 pairing, and ultra-comfortable soft fit leather.',
        specs: { ANC: '8-Mic Auto NC', Battery: '30 Hours', Weight: '250g', Charging: 'USB-C PD' },
        image: '/src/assets/images/prod_electronics_audio_1795851711442.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['croma', 'Croma', 24990, 34990, 0, '1-2 days', 'Flat ₹10,000 price drop', 'Croma Official', 'https://www.croma.com/searchB?q=Sony+WH-1000XM5'],
          ['amazon', 'Amazon', 25990, 34990, 0, '1 day', 'Prime next-day delivery', 'Appario Retail', 'https://www.amazon.in/s?k=Sony+WH-1000XM5'],
          ['tatacliq', 'Tata CLiQ', 26490, 34990, 0, '3 days', 'CLiQ Care verified warranty', 'Tata CLiQ', 'https://www.tatacliq.com/search/?text=Sony+WH-1000XM5'],
        ],
        history: [
          ['Jul', 29990],
          ['Aug', 28990],
          ['Sep', 26990],
          ['Oct', 25990],
          ['Nov', 24990],
        ],
      },
      {
        sku: 'AB-SHO-04',
        title: 'Nike Revolution 7 Road Running Shoes',
        brand: 'Nike',
        category: 'Shoes & Sneakers',
        description:
          'Soft foam midsole cushioning, breathable mesh forefoot, and generative traction lugs engineered for road running and daily walks.',
        specs: { Upper: 'Breathable Mesh', Cushion: 'Foam Midsole', Closure: 'Lace-Up', Use: 'Road Running' },
        image: '/src/assets/images/prod_shoes_sneaker_1795851711873.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.6,
        offers: [
          ['ajio', 'Ajio', 2799, 3695, 0, '3 days', 'Code SPORTS20 extra savings', 'Ajio Official', 'https://www.ajio.com/search/?text=Nike+Revolution+7'],
          ['myntra', 'Myntra', 2949, 3695, 0, '2 days', 'Easy 14-day size exchange', 'Nike India', 'https://www.myntra.com/nike-revolution-7'],
          ['flipkart', 'Flipkart', 3099, 3695, 40, '3 days', 'Bank 5% cashback', 'HSAtlasTrade', 'https://www.flipkart.com/search?q=Nike+Revolution+7'],
        ],
        history: [
          ['Jul', 3695],
          ['Aug', 3295],
          ['Sep', 3099],
          ['Oct', 2899],
          ['Nov', 2799],
        ],
      },
      {
        sku: 'AB-FAS-05',
        title: 'U.S. Polo Assn. Tailored Cotton Bomber Jacket',
        brand: 'U.S. Polo Assn.',
        category: 'Fashion & Clothing',
        description:
          'All-season 100% combed cotton zip-front bomber jacket with ribbed collar and side utility pockets.',
        specs: { Fabric: '100% Cotton', Fit: 'Regular', Wash: 'Machine Wash', Pockets: '2 Side + 1 Inner' },
        image: '/src/assets/images/prod_fashion_jacket_1795851710406.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.5,
        offers: [
          ['myntra', 'Myntra', 2399, 4599, 0, '2 days', '48% Season Markdown', 'Brand Studio', 'https://www.myntra.com/us-polo-bomber-jacket'],
          ['ajio', 'Ajio', 2499, 4599, 0, '3 days', 'Free returns', 'Reliance Brands', 'https://www.ajio.com/search/?text=US+Polo+Bomber+Jacket'],
          ['meesho', 'Meesho', 2249, 4599, 0, '4 days', 'Lowest cash-on-delivery price', 'Verified Seller', 'https://www.meesho.com/search?q=cotton+bomber+jacket'],
        ],
        history: [
          ['Jul', 3999],
          ['Aug', 3499],
          ['Sep', 2899],
          ['Oct', 2499],
          ['Nov', 2249],
        ],
      },
      {
        sku: 'AB-BEA-06',
        title: 'Minimalist 10% Vitamin C Face Serum + Ceramide Kit',
        brand: 'Minimalist',
        category: 'Beauty & Cosmetics',
        description:
          'Dermatologist-tested Ethyl Ascorbic Acid brightening serum paired with barrier-repair moisturizer for daily skincare.',
        specs: { KeyActive: '10% Vitamin C', Volume: '30ml + 50g', SkinType: 'All Skin Types', Fragrance: 'Fragrance-Free' },
        image: '/src/assets/images/prod_beauty_skincare_1795851712632.jpg',
        trending: 1,
        deal: 0,
        sponsored: 0,
        rating: 4.7,
        offers: [
          ['amazon', 'Amazon', 664, 699, 0, '1 day', 'Subscribe & Save 5%', 'Minimalist Direct', 'https://www.amazon.in/s?k=Minimalist+Vitamin+C+Serum'],
          ['flipkart', 'Flipkart', 669, 699, 40, '2 days', 'Combo offer eligible', 'SuperComNet', 'https://www.flipkart.com/search?q=Minimalist+Vitamin+C'],
          ['myntra', 'Myntra', 675, 699, 0, '2 days', '100% genuine batch verified', 'Minimalist Official', 'https://www.myntra.com/minimalist-vitamin-c'],
        ],
        history: [
          ['Jul', 699],
          ['Aug', 699],
          ['Sep', 680],
          ['Oct', 669],
          ['Nov', 664],
        ],
      },
      {
        sku: 'AB-HOM-07',
        title: 'Agaro Imperial 15-Bar Stainless Espresso Coffee Maker',
        brand: 'Agaro',
        category: 'Home & Kitchen',
        description:
          '1100W commercial 15-bar pressure espresso machine with milk frothing steam wand, thermometer gauge, and 1.25L tank.',
        specs: { Pressure: '15 Bar', Power: '1100 Watts', Capacity: '1.25 Litres', Warranty: '1 Year' },
        image: '/src/assets/images/prod_home_coffee_1795851713363.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.6,
        offers: [
          ['amazon', 'Amazon', 8999, 13999, 0, '2 days', '36% off + coupon ₹300', 'Universal Corp', 'https://www.amazon.in/s?k=Agaro+Imperial+Espresso'],
          ['flipkart', 'Flipkart', 9299, 13999, 0, '3 days', 'Axis card 5% cashback', 'RetailNet', 'https://www.flipkart.com/search?q=Agaro+Espresso+Maker'],
          ['tatacliq', 'Tata CLiQ', 9499, 13999, 0, '3 days', 'Brand warranty included', 'Tata CLiQ', 'https://www.tatacliq.com/search/?text=Agaro+Espresso'],
        ],
        history: [
          ['Jul', 10999],
          ['Aug', 10499],
          ['Sep', 9799],
          ['Oct', 9299],
          ['Nov', 8999],
        ],
      },
      {
        sku: 'AB-FUR-08',
        title: 'Wakefit Solid Sheesham & Fabric Scandinavian Lounge Chair',
        brand: 'Wakefit',
        category: 'Furniture',
        description:
          'Solid kiln-dried wood frame with ergonomic high-back lumbar support and breathable woven upholstery.',
        specs: { Frame: 'Solid Wood', Upholstery: 'Woven Polyester', Warranty: '3 Years', Assembly: 'Easy DIY' },
        image: '/src/assets/images/prod_furniture_chair_1795869524585.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.5,
        offers: [
          ['amazon', 'Amazon', 10499, 15999, 0, '4 days', 'Free scheduled installation', 'Wakefit Official', 'https://www.amazon.in/s?k=Wakefit+Lounge+Chair'],
          ['flipkart', 'Flipkart', 10899, 15999, 0, '5 days', 'No Cost EMI 6 months', 'Wakefit Store', 'https://www.flipkart.com/search?q=Wakefit+Lounge+Chair'],
        ],
        history: [
          ['Jul', 12499],
          ['Aug', 11999],
          ['Sep', 11499],
          ['Oct', 10999],
          ['Nov', 10499],
        ],
      },
      {
        sku: 'AB-WAT-09',
        title: 'Titan Edge Ceramic & Sapphire Analog Dress Watch',
        brand: 'Titan',
        category: 'Watches & Accessories',
        description:
          'Ultra-slim 40mm stainless steel dress timepiece featuring scratch-resistant sapphire glass and Japanese quartz precision.',
        specs: { Case: '40mm Stainless', Crystal: 'Sapphire', WaterResist: '50m', Warranty: '2 Years' },
        image: '/src/assets/images/prod_watch_chrono_1795851713195.jpg',
        trending: 1,
        deal: 0,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['tatacliq', 'Tata CLiQ', 7995, 9995, 0, '2 days', 'Tata Official Warranty', 'Titan World', 'https://www.tatacliq.com/search/?text=Titan+Sapphire+Watch'],
          ['amazon', 'Amazon', 8295, 9995, 0, '2 days', 'Gift wrap available', 'Titan Official', 'https://www.amazon.in/s?k=Titan+Sapphire+Watch'],
          ['myntra', 'Myntra', 8195, 9995, 0, '3 days', 'Extra 10% on first order', 'Titan Store', 'https://www.myntra.com/titan-watches'],
        ],
        history: [
          ['Jul', 9495],
          ['Aug', 9195],
          ['Sep', 8695],
          ['Oct', 8295],
          ['Nov', 7995],
        ],
      },
      {
        sku: 'AB-BOO-10',
        title: 'Atomic Habits + Psychology of Money Student Study Set',
        brand: 'Penguin & Jaico',
        category: 'Books & Education',
        description:
          'Bestselling paperback bundle covering habit building, personal finance, and productivity — popular choice for students and young earners.',
        specs: { Format: '2 Paperbacks', Language: 'English', Pages: '570 Total', Publisher: 'Original Print' },
        image: '/src/assets/images/prod_books_studykit_1795869524775.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.9,
        offers: [
          ['amazon', 'Amazon', 549, 998, 0, '1 day', 'Student combo best price', 'Cocoblu Retail', 'https://www.amazon.in/s?k=Atomic+Habits+Psychology+of+Money'],
          ['flipkart', 'Flipkart', 575, 998, 40, '2 days', 'Genuine publisher hologram', 'TrueComRetail', 'https://www.flipkart.com/search?q=Atomic+Habits+book'],
          ['meesho', 'Meesho', 499, 998, 0, '4 days', 'Free shipping', 'BookDepot', 'https://www.meesho.com/search?q=Atomic+Habits'],
        ],
        history: [
          ['Jul', 649],
          ['Aug', 620],
          ['Sep', 589],
          ['Oct', 549],
          ['Nov', 499],
        ],
      },
      {
        sku: 'AB-SPO-11',
        title: 'Boldfit Adjustable Dumbbell & Yoga Studio Home Set',
        brand: 'Boldfit',
        category: 'Sports & Fitness',
        description:
          'Non-slip textured grip dumbbells paired with high-density 6mm anti-skid yoga mat and insulated steel hydration bottle.',
        specs: { Weight: '12kg Set', MatThickness: '6mm TPE', Grip: 'Anti-Slip', CarryBag: 'Included' },
        image: '/src/assets/images/prod_sports_gear_1795851713713.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.5,
        offers: [
          ['amazon', 'Amazon', 1499, 2999, 0, '2 days', '50% Student Budget Pick', 'Boldfit Official', 'https://www.amazon.in/s?k=Boldfit+Dumbbell+Yoga+Mat'],
          ['flipkart', 'Flipkart', 1549, 2999, 0, '2 days', 'Flipkart Assured', 'Boldfit Store', 'https://www.flipkart.com/search?q=Boldfit+Dumbbell+Set'],
          ['meesho', 'Meesho', 1449, 2999, 0, '4 days', 'Cheapest COD option', 'FitnessHub', 'https://www.meesho.com/search?q=adjustable+dumbbell+set'],
        ],
        history: [
          ['Jul', 1999],
          ['Aug', 1799],
          ['Sep', 1649],
          ['Oct', 1549],
          ['Nov', 1449],
        ],
      },
      {
        sku: 'AB-TRV-12',
        title: 'Safari Polycarbonate Hardshell Cabin Suitcase (55cm)',
        brand: 'Safari',
        category: 'Travel Accessories',
        description:
          'Lightweight unbreakable polycarbonate shell with 360-degree silent spinner wheels, TSA lock, and cabin-compliant 55cm size.',
        specs: { Size: '55cm Cabin', Lock: 'TSA Combination', Wheels: '4 Dual Spinner', Warranty: '5 Years' },
        image: '/src/assets/images/prod_travel_luggage_1795869525968.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.6,
        offers: [
          ['flipkart', 'Flipkart', 2199, 6499, 0, '2 days', '66% off Travel Special', 'Safari Official', 'https://www.flipkart.com/search?q=Safari+Cabin+Suitcase+55cm'],
          ['amazon', 'Amazon', 2299, 6499, 0, '2 days', '5-Year Intl Warranty', 'Appario Retail', 'https://www.amazon.in/s?k=Safari+Cabin+Suitcase'],
          ['myntra', 'Myntra', 2499, 6499, 0, '3 days', 'Extra coupon applicable', 'Safari Store', 'https://www.myntra.com/safari-luggage'],
        ],
        history: [
          ['Jul', 3299],
          ['Aug', 2899],
          ['Sep', 2599],
          ['Oct', 2349],
          ['Nov', 2199],
        ],
      },
      {
        sku: 'AB-GRO-13',
        title: 'Happilo & Borges Kitchen Pantry Combo (Olive Oil + Almonds + Coffee)',
        brand: 'Borges & Happilo',
        category: 'Grocery',
        description:
          'Daily kitchen essentials bundle featuring 500ml Extra Virgin Cold-Pressed Olive Oil, 250g California Roasted Almonds, and 200g Arabica Ground Coffee.',
        specs: { OliveOil: '500ml Extra Virgin', Almonds: '250g Roasted', Coffee: '200g 100% Arabica', ShelfLife: '12 Months' },
        image: '/src/assets/images/prod_grocery_pack_1795870079660.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.7,
        offers: [
          ['amazon', 'Amazon', 1149, 1799, 0, '1 day', 'Fresh grocery next-day delivery', 'Supermarket Direct', 'https://www.amazon.in/s?k=extra+virgin+olive+oil+roasted+almonds'],
          ['flipkart', 'Flipkart', 1199, 1799, 0, '1-2 days', 'Flipkart Grocery Saver', 'SuperComNet', 'https://www.flipkart.com/search?q=olive+oil+roasted+almonds'],
          ['meesho', 'Meesho', 1249, 1799, 0, '3 days', 'COD available', 'FreshMart', 'https://www.meesho.com/search?q=roasted+almonds+olive+oil'],
        ],
        history: [
          ['Jul', 1499],
          ['Aug', 1399],
          ['Sep', 1299],
          ['Oct', 1199],
          ['Nov', 1149],
        ],
      },
      {
        sku: 'AB-TOY-14',
        title: 'Smartivity STEM Magnetic Robot & 3D Building Blocks Kit (64 Pcs)',
        brand: 'Smartivity',
        category: 'Toys & Games',
        description:
          'Award-winning STEM learning toy with 64 non-toxic magnetic tiles, snap gears, and motorized robot frames for ages 5–12.',
        specs: { Pieces: '64 Magnetic Tiles', AgeGroup: '5–12 Years', Material: 'BPA-Free ABS', Safety: 'BIS Certified' },
        image: '/src/assets/images/prod_toys_blocks_1795870080061.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['amazon', 'Amazon', 1349, 2499, 0, '1-2 days', '46% Kids Learning Deal', 'Smartivity Official', 'https://www.amazon.in/s?k=magnetic+building+blocks+STEM+robot'],
          ['flipkart', 'Flipkart', 1399, 2499, 0, '2 days', 'Gift wrap eligible', 'RetailNet', 'https://www.flipkart.com/search?q=magnetic+building+blocks+kids'],
          ['meesho', 'Meesho', 1299, 2499, 0, '4 days', 'Lowest budget combo', 'ToyZone India', 'https://www.meesho.com/search?q=magnetic+building+blocks'],
        ],
        history: [
          ['Jul', 1899],
          ['Aug', 1699],
          ['Sep', 1549],
          ['Oct', 1399],
          ['Nov', 1299],
        ],
      },
      {
        sku: 'AB-BAB-15',
        title: 'LuvLap Organic Cotton Baby Blanket, Feeding Bottle & Lotion Trio',
        brand: 'LuvLap',
        category: 'Baby Products',
        description:
          'Gentle newborn care combo including breathable waffle-knit organic cotton swaddle blanket, anti-colic BPA-free bottle, and sensitive baby lotion.',
        specs: { Blanket: '100% Organic Cotton', Bottle: 'BPA-Free 240ml', Lotion: '200ml Paraben-Free', Age: '0–24 Months' },
        image: '/src/assets/images/prod_baby_care_1795870079992.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['amazon', 'Amazon', 999, 1699, 0, '1-2 days', 'Dermatologist tested baby kit', 'BabyCare Official', 'https://www.amazon.in/s?k=LuvLap+baby+blanket+feeding+bottle'],
          ['flipkart', 'Flipkart', 1049, 1699, 0, '2 days', 'Assured quality seal', 'SuperComNet', 'https://www.flipkart.com/search?q=baby+blanket+feeding+bottle'],
          ['myntra', 'Myntra', 1099, 1699, 0, '3 days', 'Easy returns', 'LuvLap Store', 'https://www.myntra.com/baby-care'],
        ],
        history: [
          ['Jul', 1349],
          ['Aug', 1249],
          ['Sep', 1149],
          ['Oct', 1049],
          ['Nov', 999],
        ],
      },
      {
        sku: 'AB-AUT-16',
        title: 'Qubo 4K Pro GPS Car Dashcam with Night Vision & Windshield Mount',
        brand: 'Qubo (Hero Group)',
        category: 'Automotive Products',
        description:
          'Ultra-HD 4K wide-angle 140° car dashboard camera with Sony Starvis night sensor, built-in G-sensor emergency lock, and magnetic mount.',
        specs: { Resolution: '4K Ultra HD', FieldOfView: '140° Wide Lens', Storage: 'Up to 256GB SD', Mount: 'Magnetic Suction' },
        image: '/src/assets/images/prod_auto_dashcam_1795870081356.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.6,
        offers: [
          ['amazon', 'Amazon', 4990, 8990, 0, '1-2 days', 'Hero Group 1-Yr Warranty', 'Qubo Official', 'https://www.amazon.in/s?k=Qubo+4K+Car+Dashcam'],
          ['flipkart', 'Flipkart', 5190, 8990, 0, '2 days', 'Bank ₹500 instant off', 'RetailNet', 'https://www.flipkart.com/search?q=Qubo+Car+Dashcam'],
          ['croma', 'Croma', 5490, 8990, 0, 'Store pickup', 'Free installation guide', 'Croma Official', 'https://www.croma.com/searchB?q=Car+Dashcam'],
        ],
        history: [
          ['Jul', 6490],
          ['Aug', 5990],
          ['Sep', 5490],
          ['Oct', 5190],
          ['Nov', 4990],
        ],
      },
      {
        sku: 'AB-HEA-17',
        title: 'Philips Series 5000 Cordless All-in-One Beard & Body Trimmer',
        brand: 'Philips',
        category: 'Health & Personal Care',
        description:
          'Self-sharpening stainless steel blades, 90-minute Li-ion runtime, waterproof washable head, and weighted desktop charging dock.',
        specs: { Runtime: '90 Mins Cordless', Blades: 'Stainless Steel', Waterproof: 'IPX7 Washable', Warranty: '2+1 Years' },
        image: '/src/assets/images/prod_health_trimmer_1795870080665.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.7,
        offers: [
          ['flipkart', 'Flipkart', 1899, 3295, 0, '1-2 days', '42% Personal Care Offer', 'Philips Official', 'https://www.flipkart.com/search?q=Philips+Series+5000+Trimmer'],
          ['amazon', 'Amazon', 1999, 3295, 0, '1 day', 'Prime same-day in metro cities', 'Appario Retail', 'https://www.amazon.in/s?k=Philips+Series+5000+Trimmer'],
          ['croma', 'Croma', 2149, 3295, 0, '2 days', '2-Year India Warranty', 'Croma Official', 'https://www.croma.com/searchB?q=Philips+Trimmer'],
        ],
        history: [
          ['Jul', 2595],
          ['Aug', 2395],
          ['Sep', 2199],
          ['Oct', 1999],
          ['Nov', 1899],
        ],
      },
      {
        sku: 'AB-PET-18',
        title: 'Wiggles Smart Timed Stainless Pet Feeder & Interactive Play Ball',
        brand: 'Wiggles',
        category: 'Pet Supplies',
        description:
          'Programmable 3L dry-food dispenser with food-grade stainless steel bowl, digital meal timer, and USB-C rechargeable smart interactive pet ball.',
        specs: { Capacity: '3.0 Litres', Bowl: '304 Stainless Steel', Timer: 'Up to 6 Meals/Day', Power: 'USB-C + Backup' },
        image: '/src/assets/images/prod_pet_feeder_1795870081948.jpg',
        trending: 0,
        deal: 1,
        sponsored: 0,
        rating: 4.6,
        offers: [
          ['amazon', 'Amazon', 2699, 4499, 0, '2 days', 'Vet-approved pet safety', 'Wiggles Official', 'https://www.amazon.in/s?k=automatic+smart+pet+feeder'],
          ['flipkart', 'Flipkart', 2799, 4499, 0, '3 days', '5% SuperCoin discount', 'PetCare India', 'https://www.flipkart.com/search?q=smart+pet+feeder'],
          ['meesho', 'Meesho', 2599, 4499, 0, '4 days', 'Free shipping across India', 'HappyPaws', 'https://www.meesho.com/search?q=pet+feeder'],
        ],
        history: [
          ['Jul', 3499],
          ['Aug', 3199],
          ['Sep', 2999],
          ['Oct', 2799],
          ['Nov', 2599],
        ],
      },
      {
        sku: 'AB-GAM-19',
        title: 'Sony PlayStation 5 Slim Console (1TB SSD, DualSense Included)',
        brand: 'Sony PlayStation',
        category: 'Toys & Games',
        description:
          'Next-gen 4K 120Hz gaming console with ultra-high-speed 1TB NVMe SSD, ray tracing, Tempest 3D AudioTech, and DualSense haptic feedback controller.',
        specs: { Storage: '1TB Custom SSD', Output: '4K @ 120Hz HDR', Controller: 'DualSense Wireless', Audio: 'Tempest 3D' },
        image: '/src/assets/images/prod_gaming_console_1795870169077.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.9,
        offers: [
          ['flipkart', 'Flipkart', 49990, 54990, 0, '1-2 days', 'Flat ₹5,000 Gaming Fest off', 'MPDSLERetail', 'https://www.flipkart.com/search?q=Sony+PlayStation+5+Slim'],
          ['amazon', 'Amazon', 50990, 54990, 0, '1 day', 'No Cost EMI 9 months', 'Electronics Bazaar', 'https://www.amazon.in/s?k=Sony+PlayStation+5+Slim'],
          ['croma', 'Croma', 51490, 54990, 0, 'Same-day pickup', 'Official Sony India Warranty', 'Croma Official', 'https://www.croma.com/searchB?q=PlayStation+5+Slim'],
          ['reliance', 'Reliance Digital', 51990, 54990, 0, '2 days', 'Instant card discount', 'Reliance Digital', 'https://www.reliancedigital.in/search?q=PlayStation+5'],
        ],
        history: [
          ['Jul', 54990],
          ['Aug', 54990],
          ['Sep', 52990],
          ['Oct', 50990],
          ['Nov', 49990],
        ],
      },
      {
        sku: 'AB-GAM-20',
        title: 'Razer & Keychron RGB Mechanical Gaming Keyboard + Wireless Mouse',
        brand: 'Keychron & Razer',
        category: 'Computers & Laptops',
        description:
          '65% hot-swappable tactile mechanical RGB gaming keyboard paired with ultra-light 26K DPI wireless esports mouse and coiled aviator cable.',
        specs: { Layout: '65% Mechanical', Lighting: 'Per-Key RGB', Sensor: '26,000 DPI Optical', Connection: 'USB-C / 2.4GHz' },
        image: '/src/assets/images/prod_gaming_keyboard_1795870169911.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['amazon', 'Amazon', 4299, 6999, 0, '1 day', '39% Esports Combo Saver', 'Appario Retail', 'https://www.amazon.in/s?k=RGB+mechanical+gaming+keyboard+mouse+combo'],
          ['flipkart', 'Flipkart', 4499, 6999, 0, '2 days', 'Bank 5% cashback', 'SuperComNet', 'https://www.flipkart.com/search?q=mechanical+gaming+keyboard+mouse'],
          ['tatacliq', 'Tata CLiQ', 4699, 6999, 0, '3 days', '1-Year Replacement Warranty', 'Tata CLiQ', 'https://www.tatacliq.com/search/?text=gaming+keyboard'],
        ],
        history: [
          ['Jul', 5499],
          ['Aug', 5199],
          ['Sep', 4799],
          ['Oct', 4499],
          ['Nov', 4299],
        ],
      },
      {
        sku: 'AB-GAM-21',
        title: 'HyperX Cloud III Purple Edition Wireless Surround Gaming Headset',
        brand: 'HyperX',
        category: 'Electronics',
        description:
          'DTS Headphone:X spatial audio wireless gaming headset featuring 53mm angled drivers, memory foam ear cushions, and crystal-clear noise-cancelling mic.',
        specs: { Drivers: '53mm Neodymium', Battery: 'Up to 120 Hours', Mic: 'Detachable Boom', Compatibility: 'PC / PS5 / Mobile' },
        image: '/src/assets/images/prod_gaming_headset_1795870169539.jpg',
        trending: 1,
        deal: 1,
        sponsored: 0,
        rating: 4.8,
        offers: [
          ['croma', 'Croma', 6490, 9990, 0, '1-2 days', 'Exclusive Purple Edition Drop', 'Croma Official', 'https://www.croma.com/searchB?q=HyperX+Cloud+Wireless'],
          ['amazon', 'Amazon', 6690, 9990, 0, '1 day', 'Prime free delivery', 'Appario Retail', 'https://www.amazon.in/s?k=HyperX+Cloud+III+Wireless'],
          ['flipkart', 'Flipkart', 6890, 9990, 0, '2 days', '2-Year HP India Warranty', 'RetailNet', 'https://www.flipkart.com/search?q=HyperX+Cloud+Wireless'],
        ],
        history: [
          ['Jul', 8490],
          ['Aug', 7990],
          ['Sep', 7490],
          ['Oct', 6890],
          ['Nov', 6490],
        ],
      },
    ];

    const checkSku = db.prepare(`SELECT id FROM products WHERE sku = ?`);
    const insertProd = db.prepare(`
      INSERT INTO products (sku, title, brand, category, description, specs_json, image_url, is_trending, is_best_deal, is_sponsored, rating_avg, review_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);
    const insertOffer = db.prepare(`
      INSERT INTO platform_offers (product_id, platform_slug, platform_name, price, mrp, delivery_charge, delivery_eta, offer_note, seller_name, in_stock, affiliate_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    const insertHist = db.prepare(`
      INSERT INTO price_history (product_id, recorded_label, lowest_price) VALUES (?, ?, ?)
    `);
    const insertRev = db.prepare(`
      INSERT INTO reviews (product_id, author_name, rating, comment) VALUES (?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      for (const p of products) {
        const existing = checkSku.get(p.sku) as { id: number } | undefined;
        if (existing) continue;
        const res = insertProd.run(
          p.sku,
          p.title,
          p.brand,
          p.category,
          p.description,
          JSON.stringify(p.specs),
          p.image,
          p.trending,
          p.deal,
          p.sponsored,
          p.rating
        );
        const pid = Number(res.lastInsertRowid);
        for (const off of p.offers) {
          insertOffer.run(pid, ...off);
        }
        for (const h of p.history) {
          insertHist.run(pid, h[0], h[1]);
        }
        insertRev.run(
          pid,
          'Rohan Kulkarni',
          5,
          `Compared prices on ALLBUY and saved right away on ${p.title}. Delivered on time.`
        );
      }
    });
    tx();
    db.prepare(
      `INSERT INTO app_meta (key, value) VALUES ('catalog_seed_version', 'v3_all21')
       ON CONFLICT(key) DO UPDATE SET value = 'v3_all21'`
    ).run();
  }
}
