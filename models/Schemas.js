const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  },
  { timestamps: true }
);

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: '' },
    image: { type: String, default: '/images/prod-trench.jpg' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    gender: { type: String, enum: ['Women', 'Men', 'Unisex'], default: 'Women' },
    priceTier: { type: String, enum: ['Medium', 'Luxury'], default: 'Luxury' },
    description: { type: String, default: '' },
    outfitItems: { type: [String], default: [] },
    actualPrice: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 95 },
    salePrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 12, min: 0 },
    image: { type: String, default: '/images/prod-trench.jpg' },
    badge: { type: String, default: 'ZAYRA Edit' },
    featured: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, required: true },
    shippingAddress: { type: String, required: true },
    items: [
      {
        productId: String,
        name: String,
        category: String,
        image: String,
        actualPrice: Number,
        discountPercent: Number,
        salePrice: Number,
        quantity: Number,
      },
    ],
    totalActual: { type: Number, required: true },
    totalSale: { type: Number, required: true },
    stage: {
      type: String,
      enum: ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'],
      default: 'Placed',
    },
    stageHistory: [
      {
        stage: String,
        note: String,
        updatedAt: String,
      },
    ],
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: String, default: 'all' },
    channel: { type: String, enum: ['email', 'phone', 'both'], default: 'both' },
    recipientEmail: { type: String, default: '' },
    recipientPhone: { type: String, default: '' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = {
  User: mongoose.model('User', userSchema),
  Category: mongoose.model('Category', categorySchema),
  Product: mongoose.model('Product', productSchema),
  Order: mongoose.model('Order', orderSchema),
  Notification: mongoose.model('Notification', notificationSchema),
};
