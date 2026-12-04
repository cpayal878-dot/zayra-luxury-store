const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Models = require('../models/Schemas');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let useMongo = false;

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

function computeSalePrice(actualPrice, discountPercent) {
  const act = Math.max(0, Number(actualPrice) || 0);
  const disc = Math.min(95, Math.max(0, Number(discountPercent) || 0));
  return Math.round(act * (1 - disc / 100));
}

function readJsonDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const initial = { users: [], categories: [], products: [], orders: [], notifications: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeJsonDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

async function seedInitialData() {
  const existingUsers = await users.count();
  if (existingUsers === 0) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const custHash = await bcrypt.hash('User@123', 10);

    await users.create({
      name: 'Payal Chauhan (Owner)',
      email: 'payal@zayra.luxury',
      phone: '+91 98110 00001',
      passwordHash: adminHash,
      role: 'admin',
    });

    const demoCustomer = await users.create({
      name: 'Ananya Verma',
      email: 'customer@zayra.luxury',
      phone: '+91 98110 44556',
      passwordHash: custHash,
      role: 'customer',
    });

    const existingCats = await categories.count();
    if (existingCats === 0) {
      const seedCats = [
        {
          name: 'Clothes',
          slug: 'clothes',
          description: "Women's Couture, Men's Tailoring & Everyday Chic",
          image: '/images/prod-trench.jpg',
          active: true,
        },
        {
          name: 'Complete Outfits',
          slug: 'complete-outfits',
          description: "Head-to-Toe Styled Looks for Men & Women",
          image: '/images/prod-outfit-women.jpg',
          active: true,
        },
        {
          name: 'Makeup',
          slug: 'makeup',
          description: 'Velvet Lipsticks, Palettes & Silk Setting Powders',
          image: '/images/prod-lipstick.webp',
          active: true,
        },
        {
          name: 'Heels',
          slug: 'heels',
          description: 'Italian Stilettos, Gold Pumps & Evening Heels',
          image: '/images/prod-heels-gold.webp',
          active: true,
        },
        {
          name: 'Accessories',
          slug: 'accessories',
          description: 'Designer Handbags, Watches & Cat-Eye Sunglasses',
          image: '/images/prod-bag-prada.webp',
          active: true,
        },
        {
          name: 'Perfumes',
          slug: 'perfumes',
          description: 'Oud Royale, Floral Extrait & Signature Scents',
          image: '/images/prod-perfume-oud.jpg',
          active: true,
        },
      ];
      for (const c of seedCats) await categories.create(c);
    }

    const seedProducts = [
      // COMPLETE OUTFITS (MEN & WOMEN — LUXURY + MEDIUM)
      {
        name: "Women's Royal Gala Complete Outfit",
        category: 'Complete Outfits',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Full evening ensemble curated by Payal Chauhan — ready to wear from head to toe with matching heels, bag, lipstick & perfume.',
        outfitItems: [
          'ZAYRA Midnight Couture Gown',
          '24K Champagne Gold Stiletto Heels',
          'Saffiano Noir Structured Handbag',
          'Velvet Crimson Lip Rouge',
          'Oud & Damask Rose Extrait (50ml)',
        ],
        actualPrice: 54000,
        discountPercent: 18,
        stock: 8,
        image: '/images/prod-outfit-women.jpg',
        badge: 'Full Women Look',
        featured: true,
      },
      {
        name: "Men's Midnight Executive Complete Outfit",
        category: 'Complete Outfits',
        gender: 'Men',
        priceTier: 'Luxury',
        description: 'Complete black-tie & boardroom ensemble tailored for modern gentlemen with timepiece, eyewear & signature oud.',
        outfitItems: [
          'Italian Super 150s Wool Tuxedo Blazer',
          'Tailored Obsidian Trousers & Silk Shirt',
          'Chronograph Heritage Wristwatch',
          'Smoked Tortoise Sunglasses',
          'Noir Oud Reserve Parfum (100ml)',
        ],
        actualPrice: 48000,
        discountPercent: 15,
        stock: 10,
        image: '/images/prod-outfit-men.jpg',
        badge: 'Full Men Look',
        featured: true,
      },
      {
        name: "Women's Brunch Chic Ready Outfit",
        category: 'Complete Outfits',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Effortless medium-range complete daytime set combining a camel trench layer, classic heels, tote & floral mist.',
        outfitItems: [
          'Parisian Belted Camel Trench',
          'Classic Noir Block Heels',
          'Everyday Textured Leather Bag',
          'Rose Silk Eyeshadow & Lip Duo',
        ],
        actualPrice: 12999,
        discountPercent: 20,
        stock: 16,
        image: '/images/prod-trench.jpg',
        badge: 'Value Full Look',
        featured: true,
      },
      {
        name: "Men's Smart Atelier Casual Outfit",
        category: 'Complete Outfits',
        gender: 'Men',
        priceTier: 'Medium',
        description: 'Medium-range polished weekend outfit for men — crisp outerwear layered over tailored separates and timeless accessories.',
        outfitItems: [
          'Structured Charcoal Overshirt Jacket',
          'Breathable Cotton-Silk Dress Shirt',
          'Minimalist Classic Watch',
          'Fresh Bergamot Eau de Parfum',
        ],
        actualPrice: 11499,
        discountPercent: 15,
        stock: 15,
        image: '/images/prod-coat-mens.jpg',
        badge: 'Value Men Look',
        featured: true,
      },

      // CLOTHES (LUXURY & MEDIUM)
      {
        name: 'Obsidian Satin-Lapel Couture Gown',
        category: 'Clothes',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Floor-skimming black evening gown sculpted with a structured bodice and fluid drape.',
        actualPrice: 32000,
        discountPercent: 15,
        stock: 9,
        image: '/images/prod-dress-gown.webp',
        badge: 'Couture Edit',
        featured: true,
      },
      {
        name: 'Savile Midnight Wool Tailored Suit',
        category: 'Clothes',
        gender: 'Men',
        priceTier: 'Luxury',
        description: 'Bespoke two-piece men’s luxury suit cut from fine Italian merino wool with satin interior.',
        actualPrice: 38500,
        discountPercent: 12,
        stock: 11,
        image: '/images/prod-suit-men.jpg',
        badge: 'Bespoke Men',
        featured: true,
      },
      {
        name: 'Milano Velvet Evening Blazer',
        category: 'Clothes',
        gender: 'Men',
        priceTier: 'Medium',
        description: 'Accessible luxury evening blazer with subtle satin peak lapels, ideal for college galas and receptions.',
        actualPrice: 7999,
        discountPercent: 20,
        stock: 18,
        image: '/images/prod-blazer.jpg',
        badge: 'Mid-Luxe Hit',
        featured: true,
      },
      {
        name: 'Parisian Cashmere-Blend Trench Coat',
        category: 'Clothes',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Soft sand-beige belted trench coat crafted for effortless layering at a medium boutique price.',
        actualPrice: 6499,
        discountPercent: 15,
        stock: 20,
        image: '/images/prod-trench.jpg',
        badge: 'Best Seller',
        featured: false,
      },

      // MAKEUP
      {
        name: 'ZAYRA Velvet Rouge Matte Lipstick',
        category: 'Makeup',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Richly pigmented satin-matte crimson lipstick infused with rosehip oil in a weighted gold tube.',
        actualPrice: 1850,
        discountPercent: 15,
        stock: 40,
        image: '/images/prod-lipstick.webp',
        badge: 'Signature Shade',
        featured: true,
      },
      {
        name: 'Atelier 12-Shade Rose Gold Eyeshadow Palette',
        category: 'Makeup',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Buttery champagne shimmers and velvety espresso mattes housed in a full-mirror vanity case.',
        actualPrice: 3499,
        discountPercent: 10,
        stock: 28,
        image: '/images/prod-palette.webp',
        badge: 'Bestseller',
        featured: true,
      },
      {
        name: 'Luminous Silk Loose Setting Powder',
        category: 'Makeup',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Micro-milled translucent veil powder for an airbrushed soft-focus luxury glow all night.',
        actualPrice: 2799,
        discountPercent: 12,
        stock: 30,
        image: '/images/prod-powder.webp',
        badge: 'HD Finish',
        featured: false,
      },

      // HEELS
      {
        name: '24K Champagne Metallic Stiletto Heels',
        category: 'Heels',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Sculpted Italian leather pointed-toe stilettos finished in radiant champagne gold with cushioned soles.',
        actualPrice: 16500,
        discountPercent: 15,
        stock: 12,
        image: '/images/prod-heels-gold.webp',
        badge: 'Runway Pair',
        featured: true,
      },
      {
        name: 'Noir Classic Pointed Court Heels',
        category: 'Heels',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Timeless sleek evening heels engineered for all-day comfort and refined poise.',
        actualPrice: 5499,
        discountPercent: 18,
        stock: 22,
        image: '/images/prod-heels-ck.webp',
        badge: 'Everyday Luxe',
        featured: true,
      },

      // ACCESSORIES
      {
        name: 'Saffiano Noir Structured Designer Handbag',
        category: 'Accessories',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Architectural cross-grain leather tote with brushed gold hardware and suede-lined compartments.',
        actualPrice: 26000,
        discountPercent: 12,
        stock: 9,
        image: '/images/prod-bag-prada.webp',
        badge: 'Iconic Bag',
        featured: true,
      },
      {
        name: 'Sovereign Gold-Dial Chronograph Watch',
        category: 'Accessories',
        gender: 'Men',
        priceTier: 'Luxury',
        description: 'Sapphire-crystal Swiss-inspired chronograph wristwatch with brushed steel & warm gold bezel.',
        actualPrice: 22500,
        discountPercent: 15,
        stock: 10,
        image: '/images/prod-watch.jpg',
        badge: 'Collector Piece',
        featured: true,
      },
      {
        name: 'Riviera Acetate Sunglasses',
        category: 'Accessories',
        gender: 'Unisex',
        priceTier: 'Medium',
        description: 'UV400 polarized dark-amber frames tailored for both men and women.',
        actualPrice: 3999,
        discountPercent: 20,
        stock: 25,
        image: '/images/prod-sunglasses.jpg',
        badge: 'Unisex Edit',
        featured: false,
      },

      // PERFUMES
      {
        name: 'ZAYRA Noir Oud & Amber Extrait (100ml)',
        category: 'Perfumes',
        gender: 'Unisex',
        priceTier: 'Luxury',
        description: 'Intense smoky Assam oud, saffron, and warm Madagascar vanilla bottled in heavy smoked gold glass.',
        actualPrice: 11500,
        discountPercent: 10,
        stock: 16,
        image: '/images/prod-perfume-oud.jpg',
        badge: 'Signature Scent',
        featured: true,
      },
      {
        name: 'Velvet Peony & White Musk Eau de Parfum',
        category: 'Perfumes',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Luminous floral fragrance blending blush peony, bergamot, and cashmere musk for daily luxury.',
        actualPrice: 4499,
        discountPercent: 15,
        stock: 26,
        image: '/images/prod-perfume-floral.jpg',
        badge: 'Medium Range',
        featured: true,
      },
      // EXTRA BULK ADDITIONS (18 MORE FOR A 36-PIECE CATALOG)
      {
        name: "Women's Pastel Resort Complete Outfit",
        category: 'Complete Outfits',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Breezy resort-ready complete look styled with summer couture dress, crystal earrings, classic sunglasses & floral mist.',
        outfitItems: [
          'ZAYRA Pleated Summer Couture Dress',
          'Emerald Crystal Drop Earrings',
          'Classic Riviera Sunglasses',
          'Velvet Peony Eau de Parfum',
        ],
        actualPrice: 9999,
        discountPercent: 20,
        stock: 14,
        image: '/images/prod-top-2.webp',
        badge: 'Resort Full Look',
        featured: true,
      },
      {
        name: "Men's Heritage Champagne Complete Outfit",
        category: 'Complete Outfits',
        gender: 'Men',
        priceTier: 'Luxury',
        description: 'Refined reception & cocktail ensemble pairing tailored wool coat, leather-strap timepiece, and signature unisex parfum.',
        outfitItems: [
          'Milano Velvet Evening Blazer',
          'Tailored Charcoal Trousers',
          'Swiss Heritage Leather Belt Watch',
          'Noir Oud & Amber Extrait',
        ],
        actualPrice: 34500,
        discountPercent: 15,
        stock: 9,
        image: '/images/prod-blazer.jpg',
        badge: 'Cocktail Men Look',
        featured: true,
      },
      {
        name: 'Azure Silk Pleated Couture Dress',
        category: 'Clothes',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Flattering A-line satin-finish dress crafted for daytime celebrations and college fests.',
        actualPrice: 4899,
        discountPercent: 15,
        stock: 22,
        image: '/images/prod-top-1.webp',
        badge: 'Medium Chic',
        featured: true,
      },
      {
        name: 'Ivory Summer Breeze Midi Dress',
        category: 'Clothes',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Airy tailored midi silhouette with subtle waist cinching for effortless warm-weather elegance.',
        actualPrice: 4299,
        discountPercent: 12,
        stock: 24,
        image: '/images/prod-top-2.webp',
        badge: 'Summer Edit',
        featured: true,
      },
      {
        name: 'Charcoal Cashmere Overcoat — Men',
        category: 'Clothes',
        gender: 'Men',
        priceTier: 'Luxury',
        description: 'Structured Italian wool-cashmere men’s overcoat with horn buttons and satin lining.',
        actualPrice: 24999,
        discountPercent: 18,
        stock: 11,
        image: '/images/prod-coat-mens.jpg',
        badge: 'Winter Luxury',
        featured: true,
      },
      {
        name: 'Velvet Noir Corset & Skirt Couture Set',
        category: 'Clothes',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Sculpted faux-leather corset paired with a flowing high-waist evening skirt.',
        actualPrice: 18500,
        discountPercent: 15,
        stock: 10,
        image: '/images/prod-dress-gown.webp',
        badge: 'Runway Set',
        featured: false,
      },
      {
        name: 'Lash Couture Volume Mascara Noir',
        category: 'Makeup',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Smudge-proof intense jet-black volumizing mascara with curved silk-fiber brush.',
        actualPrice: 1450,
        discountPercent: 15,
        stock: 45,
        image: '/images/prod-powder.webp',
        badge: 'Everyday Beauty',
        featured: true,
      },
      {
        name: 'Rouge Satin Bridal Lip & Nail Duo',
        category: 'Makeup',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Matched crimson velvet lipstick and high-gloss gel nail lacquer gift duo.',
        actualPrice: 2499,
        discountPercent: 20,
        stock: 32,
        image: '/images/prod-lipstick.webp',
        badge: 'Gift Duo',
        featured: true,
      },
      {
        name: '24K Champagne Shimmer Vanity Palette',
        category: 'Makeup',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Limited-edition 18-pan metallic gold, rose-bronze, and smoked plum couture eye palette.',
        actualPrice: 8999,
        discountPercent: 10,
        stock: 14,
        image: '/images/prod-palette.webp',
        badge: 'Atelier Beauty',
        featured: false,
      },
      {
        name: 'Crimson Velvet Runway Stiletto Heels',
        category: 'Heels',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Statement ruby-red suede stilettos with 4-inch sculpted heel and memory-foam arch support.',
        actualPrice: 14999,
        discountPercent: 15,
        stock: 13,
        image: '/images/prod-heels-2.jpg',
        badge: 'Statement Heel',
        featured: true,
      },
      {
        name: 'Satin Rose-Gold Strappy Party Heels',
        category: 'Heels',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Delicate ankle-strap heels finished in shimmering champagne satin for weddings and receptions.',
        actualPrice: 4999,
        discountPercent: 20,
        stock: 25,
        image: '/images/prod-heels-gold.webp',
        badge: 'Wedding Edit',
        featured: true,
      },
      {
        name: 'Obsidian Gloss Patent Pumps',
        category: 'Heels',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Sleek black patent-finish pumps crafted for boardrooms, interviews, and evening dinners.',
        actualPrice: 4299,
        discountPercent: 15,
        stock: 20,
        image: '/images/prod-heels-ck.webp',
        badge: 'Work Chic',
        featured: false,
      },
      {
        name: 'Noir Quilted Leather Evening Tote',
        category: 'Accessories',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Supple full-grain black leather handbag with gold chain strap and velvet interior.',
        actualPrice: 21500,
        discountPercent: 12,
        stock: 10,
        image: '/images/prod-bag-black.webp',
        badge: 'Luxury Bag',
        featured: true,
      },
      {
        name: 'Azure Structured Leather Satchel',
        category: 'Accessories',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Medium-range structured top-handle bag with detachable crossbody strap.',
        actualPrice: 5999,
        discountPercent: 18,
        stock: 19,
        image: '/images/prod-bag-1.jpg',
        badge: 'Everyday Bag',
        featured: true,
      },
      {
        name: 'Emerald Crystal Drop Earrings',
        category: 'Accessories',
        gender: 'Women',
        priceTier: 'Medium',
        description: 'Faceted emerald-green crystal drop earrings set in 18K gold-plated sterling alloy.',
        actualPrice: 2999,
        discountPercent: 15,
        stock: 28,
        image: '/images/prod-jewel-1.webp',
        badge: 'Fine Jewelry',
        featured: true,
      },
      {
        name: 'Heritage Brown Leather Strap Watch',
        category: 'Accessories',
        gender: 'Men',
        priceTier: 'Medium',
        description: 'Minimalist ivory-dial dress watch with genuine Italian calfskin strap for men.',
        actualPrice: 6499,
        discountPercent: 15,
        stock: 18,
        image: '/images/prod-mwatch-1.webp',
        badge: 'Men Classic',
        featured: true,
      },
      {
        name: 'Master Collection Moonphase Watch',
        category: 'Accessories',
        gender: 'Men',
        priceTier: 'Luxury',
        description: 'Sapphire-crystal automatic dress watch engineered for collectors and groomsmen.',
        actualPrice: 34000,
        discountPercent: 10,
        stock: 7,
        image: '/images/prod-mwatch-2.webp',
        badge: 'Haute Horlogerie',
        featured: true,
      },
      {
        name: 'Coco Noir Midnight Extrait (100ml)',
        category: 'Perfumes',
        gender: 'Women',
        priceTier: 'Luxury',
        description: 'Opulent evening fragrance with bergamot, May rose, patchouli, and warm tonka bean.',
        actualPrice: 12900,
        discountPercent: 12,
        stock: 15,
        image: '/images/prod-perfume-2.webp',
        badge: 'Evening Parfum',
        featured: true,
      },
      {
        name: 'Citrus Bergamot Fresh Unisex Mist (100ml)',
        category: 'Perfumes',
        gender: 'Unisex',
        priceTier: 'Medium',
        description: 'Crisp green tea, mandarin, and cedarwood eau de toilette for everyday freshness.',
        actualPrice: 3799,
        discountPercent: 20,
        stock: 30,
        image: '/images/prod-perfume-1.webp',
        badge: 'Daily Unisex',
        featured: true,
      },
    ];

    const createdProducts = [];
    for (const p of seedProducts) {
      createdProducts.push(
        await products.create({
          ...p,
          salePrice: computeSalePrice(p.actualPrice, p.discountPercent),
        })
      );
    }

    const p1 = createdProducts[0]; // Women's Royal Gala Complete Outfit
    const p2 = createdProducts[8]; // Lipstick
    const p3 = createdProducts[16]; // Oud Perfume

    await orders.create({
      orderNumber: 'ZYR-2026-1001',
      userId: String(demoCustomer._id),
      customerName: demoCustomer.name,
      customerEmail: demoCustomer.email,
      customerPhone: demoCustomer.phone,
      shippingAddress: 'A-14, Greater Kailash Part II, New Delhi 110048',
      items: [
        {
          productId: String(p1._id),
          name: p1.name,
          category: p1.category,
          image: p1.image,
          actualPrice: p1.actualPrice,
          discountPercent: p1.discountPercent,
          salePrice: p1.salePrice,
          quantity: 1,
        },
      ],
      totalActual: p1.actualPrice,
      totalSale: p1.salePrice,
      stage: 'Shipped',
      stageHistory: [
        { stage: 'Placed', note: 'Order received by ZAYRA Concierge', updatedAt: new Date(Date.now() - 172800000).toISOString() },
        { stage: 'Confirmed', note: 'Curated & verified by Payal Chauhan Atelier', updatedAt: new Date(Date.now() - 129600000).toISOString() },
        { stage: 'Packed', note: 'Packed in signature ZAYRA ivory & gold gift trunk', updatedAt: new Date(Date.now() - 86400000).toISOString() },
        { stage: 'Shipped', note: 'Dispatched via White-Glove Express Courier', updatedAt: new Date(Date.now() - 21600000).toISOString() },
      ],
    });

    await orders.create({
      orderNumber: 'ZYR-2026-1002',
      userId: String(demoCustomer._id),
      customerName: demoCustomer.name,
      customerEmail: demoCustomer.email,
      customerPhone: demoCustomer.phone,
      shippingAddress: 'A-14, Greater Kailash Part II, New Delhi 110048',
      items: [
        {
          productId: String(p2._id),
          name: p2.name,
          category: p2.category,
          image: p2.image,
          actualPrice: p2.actualPrice,
          discountPercent: p2.discountPercent,
          salePrice: p2.salePrice,
          quantity: 1,
        },
        {
          productId: String(p3._id),
          name: p3.name,
          category: p3.category,
          image: p3.image,
          actualPrice: p3.actualPrice,
          discountPercent: p3.discountPercent,
          salePrice: p3.salePrice,
          quantity: 1,
        },
      ],
      totalActual: p2.actualPrice + p3.actualPrice,
      totalSale: p2.salePrice + p3.salePrice,
      stage: 'Confirmed',
      stageHistory: [
        { stage: 'Placed', note: 'Order received by ZAYRA Concierge', updatedAt: new Date(Date.now() - 43200000).toISOString() },
        { stage: 'Confirmed', note: 'Beauty & fragrance inspection completed', updatedAt: new Date(Date.now() - 14400000).toISOString() },
      ],
    });

    await notifications.create({
      userId: String(demoCustomer._id),
      channel: 'both',
      recipientEmail: demoCustomer.email,
      recipientPhone: demoCustomer.phone,
      title: 'Order ZYR-2026-1001 Dispatched',
      message: "Email & SMS sent: Your Women's Royal Gala Complete Outfit from ZAYRA (by Payal Chauhan) is now Shipped.",
      read: false,
    });
  }
}

async function initDB() {
  const uri = process.env.MONGO_URI;
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 1500, connectTimeoutMS: 1500, family: 4 });
      useMongo = true;
      console.log('Connected to MongoDB:', uri);
    } catch (_err) {
      useMongo = false;
      console.log('MongoDB not reachable locally; using persistent JSON fallback (data/db.json). Set MONGO_URI in .env for MongoDB.');
    }
  }
  await seedInitialData();
}

function getDbStatus() {
  return {
    engine: useMongo ? 'MongoDB (Mongoose Connected)' : 'Local JSON Store (MongoDB-Ready Fallback)',
    mongoConnected: useMongo,
  };
}

const users = {
  async count() {
    if (useMongo) return Models.User.countDocuments();
    return readJsonDb().users.length;
  },
  async findByEmail(email) {
    const normalized = String(email).toLowerCase().trim();
    if (useMongo) return Models.User.findOne({ email: normalized }).lean();
    return readJsonDb().users.find((u) => u.email === normalized) || null;
  },
  async findById(id) {
    if (useMongo) return Models.User.findById(id).lean();
    return readJsonDb().users.find((u) => u._id === id) || null;
  },
  async create(data) {
    if (useMongo) {
      const doc = await Models.User.create(data);
      return doc.toObject();
    }
    const db = readJsonDb();
    const doc = { _id: genId(), ...data, createdAt: new Date().toISOString() };
    db.users.push(doc);
    writeJsonDb(db);
    return doc;
  },
};

const categories = {
  async count() {
    if (useMongo) return Models.Category.countDocuments();
    return readJsonDb().categories.length;
  },
  async findAll(includeInactive = false) {
    if (useMongo) {
      const query = includeInactive ? {} : { active: true };
      return Models.Category.find(query).sort({ createdAt: 1 }).lean();
    }
    const list = readJsonDb().categories;
    return includeInactive ? list : list.filter((c) => c.active);
  },
  async findByName(name) {
    const clean = String(name).trim().toLowerCase();
    if (useMongo) return Models.Category.findOne({ slug: clean }).lean();
    return readJsonDb().categories.find((c) => c.slug === clean || c.name.toLowerCase() === clean) || null;
  },
  async create(data) {
    if (useMongo) {
      const doc = await Models.Category.create(data);
      return doc.toObject();
    }
    const db = readJsonDb();
    const doc = { _id: genId(), ...data, createdAt: new Date().toISOString() };
    db.categories.push(doc);
    writeJsonDb(db);
    return doc;
  },
  async toggle(id) {
    if (useMongo) {
      const cat = await Models.Category.findById(id);
      if (!cat) return null;
      cat.active = !cat.active;
      await cat.save();
      return cat.toObject();
    }
    const db = readJsonDb();
    const cat = db.categories.find((c) => c._id === id);
    if (!cat) return null;
    cat.active = !cat.active;
    writeJsonDb(db);
    return cat;
  },
  async remove(id) {
    if (useMongo) return Models.Category.findByIdAndDelete(id).lean();
    const db = readJsonDb();
    const idx = db.categories.findIndex((c) => c._id === id);
    if (idx === -1) return null;
    const [removed] = db.categories.splice(idx, 1);
    writeJsonDb(db);
    return removed;
  },
};

const products = {
  async findAll(filters = {}) {
    let list;
    if (useMongo) {
      list = await Models.Product.find({}).sort({ createdAt: -1 }).lean();
    } else {
      list = [...readJsonDb().products].reverse();
    }

    if (filters.activeCategories) {
      const allowed = new Set(filters.activeCategories.map((c) => c.toLowerCase()));
      list = list.filter((p) => allowed.has(String(p.category).toLowerCase()));
    }
    if (filters.category && filters.category !== 'all') {
      list = list.filter((p) => String(p.category).toLowerCase() === String(filters.category).toLowerCase());
    }
    if (filters.gender && filters.gender !== 'all') {
      list = list.filter((p) => String(p.gender || 'Unisex').toLowerCase() === String(filters.gender).toLowerCase());
    }
    if (filters.priceTier && filters.priceTier !== 'all') {
      list = list.filter((p) => String(p.priceTier || 'Luxury').toLowerCase() === String(filters.priceTier).toLowerCase());
    }
    if (filters.search) {
      const q = String(filters.search).toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.gender || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      );
    }
    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      list = list.filter((p) => p.salePrice >= Number(filters.minPrice));
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      list = list.filter((p) => p.salePrice <= Number(filters.maxPrice));
    }
    if (filters.minDiscount !== undefined && filters.minDiscount !== '') {
      list = list.filter((p) => p.discountPercent >= Number(filters.minDiscount));
    }
    if (filters.sort === 'price-asc') list.sort((a, b) => a.salePrice - b.salePrice);
    if (filters.sort === 'price-desc') list.sort((a, b) => b.salePrice - a.salePrice);
    if (filters.sort === 'discount') list.sort((a, b) => b.discountPercent - a.discountPercent);
    return list;
  },
  async findById(id) {
    if (useMongo) return Models.Product.findById(id).lean();
    return readJsonDb().products.find((p) => p._id === id) || null;
  },
  async create(data) {
    const payload = {
      ...data,
      gender: data.gender || 'Women',
      priceTier: data.priceTier || (Number(data.actualPrice) >= 8000 ? 'Luxury' : 'Medium'),
      outfitItems: Array.isArray(data.outfitItems) ? data.outfitItems : [],
      actualPrice: Number(data.actualPrice),
      discountPercent: Number(data.discountPercent || 0),
      salePrice: computeSalePrice(data.actualPrice, data.discountPercent),
      stock: Number(data.stock ?? 10),
    };
    if (useMongo) {
      const doc = await Models.Product.create(payload);
      return doc.toObject();
    }
    const db = readJsonDb();
    const doc = { _id: genId(), ...payload, createdAt: new Date().toISOString() };
    db.products.push(doc);
    writeJsonDb(db);
    return doc;
  },
  async createMany(items) {
    const created = [];
    for (const item of items) {
      created.push(await products.create(item));
    }
    return created;
  },
  async update(id, data) {
    const existing = await products.findById(id);
    if (!existing) return null;
    const actualPrice = data.actualPrice !== undefined ? Number(data.actualPrice) : existing.actualPrice;
    const discountPercent = data.discountPercent !== undefined ? Number(data.discountPercent) : existing.discountPercent;
    const updateData = {
      ...data,
      actualPrice,
      discountPercent,
      salePrice: computeSalePrice(actualPrice, discountPercent),
    };
    if (useMongo) {
      return Models.Product.findByIdAndUpdate(id, updateData, { new: true }).lean();
    }
    const db = readJsonDb();
    const idx = db.products.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    db.products[idx] = { ...db.products[idx], ...updateData };
    writeJsonDb(db);
    return db.products[idx];
  },
  async remove(id) {
    if (useMongo) return Models.Product.findByIdAndDelete(id).lean();
    const db = readJsonDb();
    const idx = db.products.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    const [removed] = db.products.splice(idx, 1);
    writeJsonDb(db);
    return removed;
  },
};

const orders = {
  async findAll() {
    if (useMongo) return Models.Order.find({}).sort({ createdAt: -1 }).lean();
    return [...readJsonDb().orders].reverse();
  },
  async findByUser(userId) {
    if (useMongo) return Models.Order.find({ userId }).sort({ createdAt: -1 }).lean();
    return [...readJsonDb().orders].filter((o) => o.userId === userId).reverse();
  },
  async findById(id) {
    if (useMongo) return Models.Order.findById(id).lean();
    return readJsonDb().orders.find((o) => o._id === id || o.orderNumber === id) || null;
  },
  async create(data) {
    if (useMongo) {
      const doc = await Models.Order.create(data);
      return doc.toObject();
    }
    const db = readJsonDb();
    const doc = { _id: genId(), ...data, createdAt: new Date().toISOString() };
    db.orders.push(doc);
    writeJsonDb(db);
    return doc;
  },
  async updateStage(id, stage, note) {
    const entry = {
      stage,
      note: note || `Order status updated to ${stage} by Payal Chauhan (Owner/Admin)`,
      updatedAt: new Date().toISOString(),
    };
    if (useMongo) {
      const ord = await Models.Order.findById(id);
      if (!ord) return null;
      ord.stage = stage;
      ord.stageHistory.push(entry);
      await ord.save();
      return ord.toObject();
    }
    const db = readJsonDb();
    const ord = db.orders.find((o) => o._id === id);
    if (!ord) return null;
    ord.stage = stage;
    ord.stageHistory = ord.stageHistory || [];
    ord.stageHistory.push(entry);
    writeJsonDb(db);
    return ord;
  },
};

const notifications = {
  async findForUser(userId, isAdmin = false) {
    if (useMongo) {
      const query = isAdmin ? {} : { $or: [{ userId }, { userId: 'all' }] };
      return Models.Notification.find(query).sort({ createdAt: -1 }).limit(50).lean();
    }
    const list = [...readJsonDb().notifications].reverse();
    return isAdmin ? list.slice(0, 50) : list.filter((n) => n.userId === userId || n.userId === 'all').slice(0, 50);
  },
  async create(data) {
    if (useMongo) {
      const doc = await Models.Notification.create(data);
      return doc.toObject();
    }
    const db = readJsonDb();
    const doc = { _id: genId(), ...data, createdAt: new Date().toISOString() };
    db.notifications.push(doc);
    writeJsonDb(db);
    return doc;
  },
  async markAllRead(userId) {
    if (useMongo) {
      await Models.Notification.updateMany({ userId }, { read: true });
      return;
    }
    const db = readJsonDb();
    db.notifications.forEach((n) => {
      if (n.userId === userId || n.userId === 'all') n.read = true;
    });
    writeJsonDb(db);
  },
};

module.exports = {
  initDB,
  getDbStatus,
  computeSalePrice,
  users,
  categories,
  products,
  orders,
  notifications,
};
