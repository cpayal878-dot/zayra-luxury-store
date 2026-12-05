require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const XLSX = require('xlsx');

const db = require('./db/dataStore');
const { signToken, authenticate, optionalAuth, requireAdmin } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const DEFAULT_IMAGES = {
  clothes: '/images/prod-trench.jpg',
  outfits: '/images/prod-outfit-women.jpg',
  makeup: '/images/prod-lipstick.webp',
  heels: '/images/prod-heels-gold.webp',
  accessories: '/images/prod-bag-prada.webp',
  perfumes: '/images/prod-perfume-oud.jpg',
};

function pickProductImage(category, rawImage) {
  if (rawImage && typeof rawImage === 'string' && rawImage.trim()) return rawImage.trim();
  const cat = String(category || '').toLowerCase();
  if (cat.includes('outfit')) return DEFAULT_IMAGES.outfits;
  if (cat.includes('makeup')) return DEFAULT_IMAGES.makeup;
  if (cat.includes('heel') || cat.includes('shoe')) return DEFAULT_IMAGES.heels;
  if (cat.includes('accessor') || cat.includes('bag') || cat.includes('watch')) return DEFAULT_IMAGES.accessories;
  if (cat.includes('perfume') || cat.includes('scent')) return DEFAULT_IMAGES.perfumes;
  return DEFAULT_IMAGES.clothes;
}

// Health & DB Mode
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'ZAYRA', owner: 'Payal Chauhan', ...db.getDbStatus() });
});

// ==================== AUTH ROUTES (JWT TOKEN) ====================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    const existing = await db.users.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Account already exists with this email' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.users.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: (phone || '').trim(),
      passwordHash,
      role: 'customer',
    });

    await db.notifications.create({
      userId: String(user._id),
      channel: user.phone ? 'both' : 'email',
      recipientEmail: user.email,
      recipientPhone: user.phone || 'Not provided',
      title: 'Welcome to ZAYRA by Payal Chauhan',
      message: `Email${user.phone ? ' & SMS' : ''} dispatched to ${user.email}: Your private ZAYRA member token is active.`,
      read: false,
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await db.users.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = signToken(user);
    res.json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  const user = await db.users.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    user: { id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
});

// ==================== CATEGORY ROUTES ====================
app.get('/api/categories', optionalAuth, async (req, res) => {
  const includeInactive = req.query.all === 'true' && req.user?.role === 'admin';
  const list = await db.categories.findAll(includeInactive);
  res.json(list);
});

app.post('/api/categories', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, description, image } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    const cleanName = name.trim();
    const existing = await db.categories.findByName(cleanName);
    if (existing) {
      return res.status(409).json({ error: 'Category already exists' });
    }
    const cat = await db.categories.create({
      name: cleanName,
      slug: cleanName.toLowerCase().replace(/\s+/g, '-'),
      description: (description || `Curated ${cleanName} collection`).trim(),
      image: pickProductImage(cleanName, image),
      active: true,
    });
    res.status(201).json(cat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/categories/:id/toggle', authenticate, requireAdmin, async (req, res) => {
  const updated = await db.categories.toggle(req.params.id);
  if (!updated) return res.status(404).json({ error: 'Category not found' });
  res.json(updated);
});

app.delete('/api/categories/:id', authenticate, requireAdmin, async (req, res) => {
  const removed = await db.categories.remove(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Category not found' });
  res.json({ ok: true, removed });
});

// ==================== PRODUCT ROUTES ====================
app.get('/api/products', optionalAuth, async (req, res) => {
  try {
    const showAllCategories = req.query.admin === 'true' && req.user?.role === 'admin';
    let activeCategories = null;
    if (!showAllCategories) {
      const cats = await db.categories.findAll(false);
      activeCategories = cats.map((c) => c.name);
    }

    const list = await db.products.findAll({
      activeCategories,
      category: req.query.category,
      gender: req.query.gender,
      priceTier: req.query.priceTier,
      search: req.query.search,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      minDiscount: req.query.minDiscount,
      sort: req.query.sort,
    });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name, category, gender, priceTier, outfitItems, description, actualPrice, discountPercent, stock, image, badge, featured } = req.body;
    if (!name || !category || actualPrice === undefined) {
      return res.status(400).json({ error: 'Name, category, and actualPrice are required' });
    }
    const parsedOutfit = Array.isArray(outfitItems)
      ? outfitItems
      : typeof outfitItems === 'string' && outfitItems.trim()
      ? outfitItems.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const product = await db.products.create({
      name: name.trim(),
      category: category.trim(),
      gender: gender || 'Women',
      priceTier: priceTier || (Number(actualPrice) >= 8000 ? 'Luxury' : 'Medium'),
      outfitItems: parsedOutfit,
      description: (description || 'Curated by Payal Chauhan for ZAYRA Atelier.').trim(),
      actualPrice: Number(actualPrice),
      discountPercent: Number(discountPercent || 0),
      stock: Number(stock ?? 10),
      image: pickProductImage(category, image),
      badge: (badge || 'ZAYRA Edit').trim(),
      featured: featured !== false,
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', authenticate, requireAdmin, async (req, res) => {
  const updated = await db.products.update(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Product not found' });
  res.json(updated);
});

app.delete('/api/products/:id', authenticate, requireAdmin, async (req, res) => {
  const removed = await db.products.remove(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Product not found' });
  res.json({ ok: true, removed });
});

// Sample Excel Template Download
app.get('/api/products/excel-template', (_req, res) => {
  const rows = [
    {
      name: 'ZAYRA Velvet Berry Lip Gloss',
      category: 'Makeup',
      gender: 'Women',
      priceTier: 'Medium',
      actualPrice: 1650,
      discountPercent: 15,
      stock: 30,
      badge: 'Beauty Hit',
      description: 'Hydrating high-shine berry lip lacquer in gold compact.',
      image: '/images/prod-lipstick.webp',
    },
    {
      name: "Men's Ivory Silk Gala Complete Outfit",
      category: 'Complete Outfits',
      gender: 'Men',
      priceTier: 'Luxury',
      actualPrice: 36000,
      discountPercent: 15,
      stock: 10,
      badge: 'Full Men Look',
      outfitItems: 'Ivory Silk Bandhgala | Tailored Black Trousers | Gold Watch | Oud Parfum',
      description: 'Head-to-toe men gala ensemble ready to wear.',
      image: '/images/prod-outfit-men.jpg',
    },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'ZAYRA_Products');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename="zayra-bulk-products-template.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

// Bulk Excel / CSV Product Upload
app.post('/api/products/bulk-excel', authenticate, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an Excel (.xlsx/.xls) or CSV file' });
    }
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheet = workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { defval: '' });

    if (!rows.length) {
      return res.status(400).json({ error: 'Uploaded Excel sheet is empty' });
    }

    const toCreate = [];
    const seenCategories = new Set();

    for (const row of rows) {
      const name = String(row.name || row.Name || row.Product || '').trim();
      const category = String(row.category || row.Category || 'Clothes').trim();
      const gender = String(row.gender || row.Gender || 'Women').trim();
      const actualPrice = Number(row.actualPrice || row.ActualPrice || row.Act || row.price || 0);
      const priceTier = String(row.priceTier || row.PriceTier || (actualPrice >= 8000 ? 'Luxury' : 'Medium')).trim();
      const discountPercent = Number(row.discountPercent || row.Discount || row.Dist || 0);
      const stock = Number(row.stock || row.Stock || 12);
      const badge = String(row.badge || row.Badge || 'Bulk Import').trim();
      const description = String(row.description || row.Description || 'Imported via ZAYRA Catalog Excel').trim();
      const outfitRaw = String(row.outfitItems || row.OutfitItems || '').trim();
      const outfitItems = outfitRaw ? outfitRaw.split('|').map((s) => s.trim()).filter(Boolean) : [];
      const image = pickProductImage(category, row.image || row.Image);

      if (!name || !actualPrice) continue;
      seenCategories.add(category);
      toCreate.push({
        name,
        category,
        gender: ['Women', 'Men', 'Unisex'].includes(gender) ? gender : 'Women',
        priceTier: ['Medium', 'Luxury'].includes(priceTier) ? priceTier : 'Luxury',
        outfitItems,
        actualPrice,
        discountPercent,
        stock,
        badge,
        description,
        image,
        featured: true,
      });
    }

    if (!toCreate.length) {
      return res.status(400).json({ error: 'No valid rows found. Include columns: name, category, actualPrice, discountPercent' });
    }

    for (const catName of seenCategories) {
      const exists = await db.categories.findByName(catName);
      if (!exists) {
        await db.categories.create({
          name: catName,
          slug: catName.toLowerCase().replace(/\s+/g, '-'),
          description: `Curated ${catName} collection`,
          image: pickProductImage(catName, ''),
          active: true,
        });
      }
    }

    const created = await db.products.createMany(toCreate);
    res.status(201).json({ importedCount: created.length, products: created });
  } catch (err) {
    res.status(500).json({ error: `Excel parse error: ${err.message}` });
  }
});

// ==================== ORDER & TRACKING ROUTES ====================
app.post('/api/orders', authenticate, async (req, res) => {
  try {
    const { items, customerName, customerEmail, customerPhone, shippingAddress } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ error: 'Bag is empty' });
    }
    if (!customerEmail || !customerPhone || !shippingAddress) {
      return res.status(400).json({ error: 'Email, phone, and shipping address are required for notifications & delivery' });
    }

    const verifiedItems = [];
    let totalActual = 0;
    let totalSale = 0;

    for (const item of items) {
      const prod = await db.products.findById(item.productId);
      if (!prod) continue;
      const qty = Math.max(1, Number(item.quantity || 1));
      verifiedItems.push({
        productId: String(prod._id),
        name: prod.name,
        category: prod.category,
        image: prod.image,
        actualPrice: prod.actualPrice,
        discountPercent: prod.discountPercent,
        salePrice: prod.salePrice,
        quantity: qty,
      });
      totalActual += prod.actualPrice * qty;
      totalSale += prod.salePrice * qty;
    }

    if (!verifiedItems.length) {
      return res.status(400).json({ error: 'No valid products in order' });
    }

    const orderNumber = `ZYR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const order = await db.orders.create({
      orderNumber,
      userId: req.user.id,
      customerName: customerName || req.user.name,
      customerEmail,
      customerPhone,
      shippingAddress,
      items: verifiedItems,
      totalActual,
      totalSale,
      stage: 'Placed',
      stageHistory: [
        {
          stage: 'Placed',
          note: 'Order placed and received by ZAYRA (Payal Chauhan Atelier)',
          updatedAt: new Date().toISOString(),
        },
      ],
    });

    await db.notifications.create({
      userId: req.user.id,
      channel: 'both',
      recipientEmail: customerEmail,
      recipientPhone: customerPhone,
      title: `Order ${orderNumber} Placed`,
      message: `Email sent to ${customerEmail} & SMS sent to ${customerPhone}: Thank you for shopping with ZAYRA (worth ₹${totalSale.toLocaleString('en-IN')}).`,
      read: false,
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/orders/my', authenticate, async (req, res) => {
  const list = await db.orders.findByUser(req.user.id);
  res.json(list);
});

app.get('/api/orders', authenticate, requireAdmin, async (_req, res) => {
  const list = await db.orders.findAll();
  res.json(list);
});

app.patch('/api/orders/:id/stage', authenticate, requireAdmin, async (req, res) => {
  try {
    const { stage, note } = req.body;
    const validStages = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
    if (!validStages.includes(stage)) {
      return res.status(400).json({ error: 'Invalid order stage' });
    }
    const updated = await db.orders.updateStage(req.params.id, stage, note);
    if (!updated) return res.status(404).json({ error: 'Order not found' });

    await db.notifications.create({
      userId: updated.userId,
      channel: 'both',
      recipientEmail: updated.customerEmail,
      recipientPhone: updated.customerPhone,
      title: `Order ${updated.orderNumber} → ${stage}`,
      message: `Email (${updated.customerEmail}) & SMS (${updated.customerPhone}): Your ZAYRA order stage is now "${stage}".`,
      read: false,
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== NOTIFICATIONS ROUTES ====================
app.get('/api/notifications', authenticate, async (req, res) => {
  const list = await db.notifications.findForUser(req.user.id, req.user.role === 'admin');
  res.json(list);
});

app.post('/api/notifications/read-all', authenticate, async (req, res) => {
  await db.notifications.markAllRead(req.user.id);
  res.json({ ok: true });
});

app.post('/api/notifications/test', authenticate, requireAdmin, async (req, res) => {
  const { channel, recipientEmail, recipientPhone, title, message } = req.body;
  const notif = await db.notifications.create({
    userId: 'all',
    channel: channel || 'both',
    recipientEmail: recipientEmail || 'customer@zayra.luxury',
    recipientPhone: recipientPhone || '+91 98110 44556',
    title: title || 'ZAYRA VIP Dispatch',
    message: message || 'Private Atelier privilege alert from Payal Chauhan dispatched via Email & Phone.',
    read: false,
  });
  res.status(201).json(notif);
});

// ==================== SALES ANALYTICS ROUTES ====================
app.get('/api/sales', authenticate, requireAdmin, async (_req, res) => {
  try {
    const allOrders = await db.orders.findAll();
    const allProducts = await db.products.findAll({});
    const allCats = await db.categories.findAll(true);

    let totalRevenue = 0;
    let totalDiscountSaved = 0;
    const categoryRevenue = {};
    const stageCounts = { Placed: 0, Confirmed: 0, Packed: 0, Shipped: 0, Delivered: 0 };

    for (const ord of allOrders) {
      totalRevenue += ord.totalSale || 0;
      totalDiscountSaved += Math.max(0, (ord.totalActual || 0) - (ord.totalSale || 0));
      stageCounts[ord.stage] = (stageCounts[ord.stage] || 0) + 1;
      for (const item of ord.items || []) {
        const cat = item.category || 'Other';
        categoryRevenue[cat] = (categoryRevenue[cat] || 0) + (item.salePrice || 0) * (item.quantity || 1);
      }
    }

    res.json({
      totalRevenue,
      totalDiscountSaved,
      totalOrders: allOrders.length,
      avgOrderValue: allOrders.length ? Math.round(totalRevenue / allOrders.length) : 0,
      totalProducts: allProducts.length,
      activeCategories: allCats.filter((c) => c.active).length,
      categoryRevenue,
      stageCounts,
      recentOrders: allOrders.slice(0, 6),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SPA fallback
app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

db.initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`ZAYRA by Payal Chauhan running on http://localhost:${PORT}`);
      console.log(`Database Engine: ${db.getDbStatus().engine}`);
    });
  })
  .catch(() => {
    console.error('Database initialization failed; server will not start.');
    process.exit(1);
  });
