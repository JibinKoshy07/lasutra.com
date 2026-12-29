const { randomBytes } = require('crypto');
const { pool, withTransaction } = require('./pool');
const env = require('../config/env');
const { hashPassword } = require('../middleware/auth');
const { slugify } = require('../utils/helpers');

/** URL-safe random password used when no ADMIN_PASSWORD is configured. */
const randomPassword = () => randomBytes(18).toString('base64url');

/**
 * Catalogue seed. Image URLs point at a stable public CDN so the storefront
 * looks complete on first boot; admins can replace them from the console.
 */
const CATEGORIES = [
  { name: 'Graphic Tees', description: 'Statement prints and logo tees on heavyweight cotton.', image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=700&q=80', children: ['Logo Tees', 'Art Prints'] },
  { name: 'Oversized', description: 'Relaxed, boxy fits with dropped shoulders.', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=700&q=80', children: ['Boxy Fit', 'Drop Shoulder'] },
  { name: 'Essentials', description: 'Everyday crews and v-necks in organic cotton.', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=700&q=80', children: ['Crew Neck', 'V-Neck'] },
  { name: 'Crop Tops', description: 'Cropped and boxy cuts made to layer.', image: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=700&q=80' },
  { name: 'Long Sleeve', description: 'Heavyweight long sleeves for cooler days.', image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=700&q=80' },
  { name: 'Polo', description: 'Clean knit polos in breathable pique cotton.', image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=700&q=80' },
  { name: 'Premium', description: 'Our finest fabrics - Pima cotton and heavyweight jersey.', image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=700&q=80', children: ['Pima Cotton', 'Heavyweight'] },
  { name: 'Vintage Wash', description: 'Garment-dyed tees with a lived-in fade.', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=700&q=80' },
];

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const IMG = {
  crew: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=80',
  model: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=80',
  folded: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=900&q=80',
  longSleeve: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=900&q=80',
  oversized: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=900&q=80',
  crop: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=900&q=80',
  vneck: 'https://images.unsplash.com/photo-1554568218-0f1715e72254?w=900&q=80',
  pima: 'https://images.unsplash.com/photo-1564859228273-274232fdb516?w=900&q=80',
  pocket: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=900&q=80',
  premium: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=900&q=80',
  polo: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=900&q=80',
  vintage: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=900&q=80',
};

const PRODUCTS = [
  {
    name: 'Boxy Heavyweight Tee - Off White',
    category: 'Oversized',
    sub: 'Boxy Fit',
    price: 1499,
    compareAt: 1899,
    fabric: '240 GSM Organic Cotton',
    stock: 42,
    colors: ['Off White', 'Black', 'Sand'],
    images: [IMG.crew, IMG.folded],
    description:
      'Our signature boxy tee in dense 240 GSM organic cotton. Dropped shoulders, a structured body and a clean neckline that keeps its shape wash after wash.',
    flags: { featured: true, bestseller: true, newArrival: true },
    rating: 4.9,
    reviews: 214,
  },
  {
    name: 'Drop-Shoulder Tee - Washed Black',
    category: 'Oversized',
    sub: 'Drop Shoulder',
    price: 1699,
    compareAt: 2099,
    fabric: '260 GSM Cotton',
    stock: 28,
    colors: ['Washed Black', 'Slate'],
    images: [IMG.oversized, IMG.longSleeve],
    description:
      'A relaxed drop-shoulder cut in heavyweight cotton with a soft washed finish. Built for that lived-in look from day one.',
    flags: { featured: true, newArrival: true },
    rating: 4.7,
    reviews: 132,
  },
  {
    name: 'Classic Crew Tee - White',
    category: 'Essentials',
    sub: 'Crew Neck',
    price: 799,
    compareAt: 999,
    fabric: '200 GSM Cotton Jersey',
    stock: 64,
    colors: ['White', 'Black', 'Navy', 'Grey'],
    images: [IMG.crew, IMG.model],
    description:
      'The one you reach for first. A clean crew neck in breathable 200 GSM cotton jersey with a fit that sits just right - not too slim, not too boxy.',
    flags: { bestseller: true },
    rating: 4.8,
    reviews: 486,
  },
  {
    name: 'Everyday V-Neck Tee',
    category: 'Essentials',
    sub: 'V-Neck',
    price: 899,
    fabric: '200 GSM Cotton Jersey',
    stock: 40,
    colors: ['Black', 'White', 'Olive'],
    images: [IMG.vneck, IMG.model],
    description:
      'A modern v-neck with a subtle, not-too-deep neckline and soft hand feel. Layer it or wear it solo.',
    flags: {},
    rating: 4.5,
    reviews: 143,
  },
  {
    name: 'Arch Logo Graphic Tee',
    category: 'Graphic Tees',
    sub: 'Logo Tees',
    price: 1299,
    compareAt: 1599,
    fabric: '220 GSM Cotton',
    stock: 36,
    colors: ['White', 'Black', 'Forest'],
    images: [IMG.folded, IMG.premium],
    description:
      'Our arch logo printed with a soft-hand water-based ink on a 220 GSM tee. Minimal front hit, bold back print.',
    flags: { featured: true, bestseller: true },
    rating: 4.6,
    reviews: 201,
  },
  {
    name: 'Sunset Art Print Tee',
    category: 'Graphic Tees',
    sub: 'Art Prints',
    price: 1399,
    fabric: '220 GSM Cotton',
    stock: 24,
    colors: ['Sand', 'Black'],
    images: [IMG.premium, IMG.vintage],
    description:
      'A limited sunset art print on heavyweight cotton. Screen printed in small batches - when it is gone, it is gone.',
    flags: { newArrival: true },
    rating: 4.7,
    reviews: 88,
  },
  {
    name: 'Cropped Boxy Tee',
    category: 'Crop Tops',
    price: 1199,
    compareAt: 1499,
    fabric: '220 GSM Cotton',
    stock: 30,
    colors: ['White', 'Black', 'Rose'],
    images: [IMG.crop, IMG.crew],
    description:
      'A cropped, boxy cut with a raw-feel hem. Cut from the same heavyweight cotton as our best-selling tee.',
    flags: { featured: true, newArrival: true },
    rating: 4.6,
    reviews: 77,
  },
  {
    name: 'Heavyweight Long Sleeve Tee',
    category: 'Long Sleeve',
    price: 1599,
    compareAt: 1899,
    fabric: '260 GSM Cotton',
    stock: 26,
    colors: ['Black', 'Bone'],
    images: [IMG.longSleeve, IMG.oversized],
    description:
      'A long sleeve in dense 260 GSM cotton with ribbed cuffs and a clean neckline. Substantial enough to wear on its own.',
    flags: { newArrival: true },
    rating: 4.8,
    reviews: 64,
  },
  {
    name: 'Pima Cotton Polo',
    category: 'Polo',
    price: 1999,
    compareAt: 2399,
    fabric: 'Pima Cotton Pique',
    stock: 22,
    colors: ['Navy', 'White', 'Olive'],
    images: [IMG.polo, IMG.pima],
    description:
      'A refined knit polo in breathable Pima cotton pique. Mother-of-pearl buttons and a tidy collar that holds its shape.',
    flags: { featured: true },
    rating: 4.7,
    reviews: 52,
  },
  {
    name: 'Premium Pima Crew Tee',
    category: 'Premium',
    sub: 'Pima Cotton',
    price: 1799,
    fabric: 'Pima Cotton',
    stock: 34,
    colors: ['Black', 'White', 'Grey'],
    images: [IMG.pima, IMG.crew],
    description:
      'Long-staple Pima cotton with an exceptionally smooth, durable hand. Our most comfortable everyday tee.',
    flags: { bestseller: true },
    rating: 4.9,
    reviews: 118,
  },
  {
    name: 'Vintage Wash Tee - Faded Indigo',
    category: 'Vintage Wash',
    price: 1499,
    compareAt: 1799,
    fabric: '240 GSM Cotton',
    stock: 20,
    colors: ['Faded Indigo', 'Washed Grey'],
    images: [IMG.vintage, IMG.pocket],
    description:
      'Garment-dyed and washed for a soft, lived-in fade. No two pieces fade exactly the same way.',
    flags: { newArrival: true },
    rating: 4.5,
    reviews: 59,
  },
  {
    name: 'Heavyweight Pocket Tee',
    category: 'Premium',
    sub: 'Heavyweight',
    price: 1899,
    fabric: '280 GSM Cotton',
    stock: 18,
    colors: ['Black', 'Ecru', 'Rust'],
    images: [IMG.pocket, IMG.oversized],
    description:
      'A 280 GSM pocket tee with a reinforced chest pocket and a structured body. The heavyweight of the lineup.',
    flags: { featured: true },
    rating: 4.8,
    reviews: 47,
  },
];

const seedAdmin = async (client) => {
  const { rows } = await client.query('SELECT id FROM admins WHERE email = $1', [env.seed.adminEmail]);
  if (rows.length) return false;

  // No ADMIN_PASSWORD configured: generate a strong one and print it once.
  // It is never stored in plain text, so this log line is the only copy.
  const generated = !env.seed.adminPassword;
  const password = env.seed.adminPassword || randomPassword();
  const passwordHash = await hashPassword(password);
  await client.query('INSERT INTO admins (name, email, password_hash, role) VALUES ($1,$2,$3,$4)', [
    env.seed.adminName,
    env.seed.adminEmail,
    passwordHash,
    'superadmin',
  ]);
  console.log(`[seed] admin created: ${env.seed.adminEmail}`);
  if (generated) {
    console.log(`[seed] generated admin password (shown once, change it after login): ${password}`);
  }
  return true;
};

const seedCategories = async (client) => {
  const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM categories');
  if (rows[0].count > 0) return false;

  const ids = {};
  let order = 0;
  for (const category of CATEGORIES) {
    const parent = await client.query(
      `INSERT INTO categories (name, slug, description, image, sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [category.name, slugify(category.name), category.description, category.image || null, order++]
    );
    ids[category.name] = parent.rows[0].id;

    for (const child of category.children || []) {
      const sub = await client.query(
        `INSERT INTO categories (name, slug, description, parent_id, sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [child, slugify(child), `${child} - a curated selection under ${category.name}.`, parent.rows[0].id, order++]
      );
      ids[`${category.name}/${child}`] = sub.rows[0].id;
    }
  }
  console.log(`[seed] ${CATEGORIES.length} categories created`);
  return ids;
};

const seedProducts = async (client, categoryIds) => {
  const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM products');
  if (rows[0].count > 0) return false;

  let skuCounter = 1001;
  for (const product of PRODUCTS) {
    const categoryId = product.sub
      ? categoryIds[`${product.category}/${product.sub}`]
      : categoryIds[product.category];

    await client.query(
      `INSERT INTO products
         (name, slug, sku, category_id, description, fabric, price, compare_at_price, image, images,
          sizes, colors, stock, is_featured, is_new_arrival, is_bestseller, rating, review_count)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        product.name,
        slugify(product.name),
        `LS-${skuCounter++}`,
        categoryId || null,
        product.description,
        product.fabric,
        product.price,
        product.compareAt || null,
        product.images[0],
        JSON.stringify(product.images),
        JSON.stringify(SIZES),
        JSON.stringify(product.colors || []),
        product.stock,
        product.flags?.featured === true,
        product.flags?.newArrival === true,
        product.flags?.bestseller === true,
        product.rating || 0,
        product.reviews || 0,
      ]
    );
  }
  console.log(`[seed] ${PRODUCTS.length} products created`);
  return true;
};

/** Adds a demo shopper with an address and a sample order so the console has data. */
const seedDemoCustomer = async (client) => {
  // Optional sample shopper. Skipped unless a password is configured, so the
  // app never ships a known customer login.
  if (!env.seed.demoCustomerPassword) return false;

  const email = 'priya@example.com';
  const existing = await client.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length) return false;

  const passwordHash = await hashPassword(env.seed.demoCustomerPassword);
  const user = await client.query(
    `INSERT INTO users (name, email, phone, password_hash) VALUES ($1,$2,$3,$4) RETURNING id`,
    ['Priya Sharma', email, '+91 98765 43210', passwordHash]
  );
  const userId = user.rows[0].id;

  const address = await client.query(
    `INSERT INTO addresses (user_id, label, full_name, phone, line1, line2, city, state, postal_code, country, is_default)
     VALUES ($1,'Home','Priya Sharma','+91 98765 43210','14 Rose Garden Lane','Banjara Hills','Hyderabad','Telangana','500034','India',true)
     RETURNING *`,
    [userId]
  );

  const products = await client.query('SELECT id, name, price, image FROM products ORDER BY id LIMIT 2');
  if (products.rows.length === 0) return true;

  const lines = products.rows.map((product) => ({
    product,
    quantity: product.id === products.rows[0].id ? 1 : 2,
    lineTotal: Number(product.price) * (product.id === products.rows[0].id ? 1 : 2),
  }));
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

  const order = await client.query(
    `INSERT INTO orders
       (order_number, user_id, status, payment_status, payment_method, subtotal, shipping_fee, total_amount,
        item_count, customer_name, customer_email, customer_phone, shipping_address, notes)
     VALUES ($1,$2,'Confirmed','Paid','UPI',$3,0,$3,$4,'Priya Sharma',$5,'+91 98765 43210',$6,'Gift wrap requested')
     RETURNING id`,
    [
      `LS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-DEMO01`,
      userId,
      subtotal,
      lines.length,
      email,
      JSON.stringify({
        fullName: 'Priya Sharma',
        phone: '+91 98765 43210',
        line1: address.rows[0].line1,
        line2: address.rows[0].line2,
        city: 'Hyderabad',
        state: 'Telangana',
        postalCode: '500034',
        country: 'India',
        label: 'Home',
      }),
    ]
  );

  for (const line of lines) {
    await client.query(
      `INSERT INTO order_items (order_id, product_id, product_name, product_image, size, color, unit_price, quantity, line_total)
       VALUES ($1,$2,$3,$4,'M','Black',$5,$6,$7)`,
      [order.rows[0].id, line.product.id, line.product.name, line.product.image, line.product.price, line.quantity, line.lineTotal]
    );
  }

  await client.query(
    `INSERT INTO order_status_history (order_id, status, note, actor) VALUES
       ($1,'Pending','Order placed by customer','customer'),
       ($1,'Confirmed','Payment verified via UPI','admin:1')`,
    [order.rows[0].id]
  );

  console.log(`[seed] demo customer created: ${email}`);
  return true;
};

const seed = async () => {
  await withTransaction(async (client) => {
    await seedAdmin(client);
    const categoryIds = await seedCategories(client);
    if (categoryIds) await seedProducts(client, categoryIds);
    await seedDemoCustomer(client);
  });
};

if (require.main === module) {
  seed()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[seed] failed:', err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seed, CATEGORIES, PRODUCTS };
