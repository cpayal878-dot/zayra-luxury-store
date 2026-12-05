const previewState = {
  categories: [],
  products: [],
  slideIndex: 0,
  homeCategory: 'all',
  outfitGender: 'all',
  filters: { category: 'all', gender: 'all', tier: 'all', search: '', min: '', max: '', discount: 0, sort: 'featured' },
  cart: [],
  demoOrder: null,
  trackingIndex: 0,
  trackingTimer: null,
};

const trackingStages = [
  { title: 'Order Confirmed', description: 'Your sample order has been confirmed.' },
  { title: 'Packed', description: 'Your ZAYRA pieces have been carefully packed.' },
  { title: 'Shipped', description: 'Your sample parcel has left the atelier.' },
  { title: 'Out for Delivery', description: 'Your demo parcel is on its way today.' },
  { title: 'Delivered', description: 'Your sample delivery is complete.' },
];

const money = (value) => '₹' + Number(value || 0).toLocaleString('en-IN');
const byId = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function safeImage(value) {
  return typeof value === 'string' && value.startsWith('/images/') && !value.includes('..') && !value.includes('\\')
    ? value
    : '/images/banner-1.jpg';
}

function showToast(message) {
  const stack = byId('toastStack');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function navigateTo(view) {
  document.querySelectorAll('.page-view').forEach((section) => section.classList.remove('active'));
  byId(`view-${view}`)?.classList.add('active');
  document.querySelectorAll('.nav-link[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === view);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (view === 'products') renderCatalog();
}

function goToProductsCategory(category) {
  previewState.filters.category = category;
  navigateTo('products');
  renderFilters();
  renderCatalog();
}

function goToProductsGender(gender) {
  previewState.filters.gender = gender;
  previewState.filters.category = 'all';
  navigateTo('products');
  const input = document.querySelector(`input[name="genderFilter"][value="${gender}"]`);
  if (input) input.checked = true;
  renderFilters();
  renderCatalog();
}

function renderCategories() {
  const categories = previewState.categories;
  byId('homeCategoriesGrid').innerHTML = categories.map((category) => `
    <button class="cat-photo-card" data-category="${escapeHtml(category.name)}" aria-label="Browse ${escapeHtml(category.name)}">
      <img src="${escapeHtml(safeImage(category.image))}" alt="${escapeHtml(category.name)}" loading="lazy" />
      <span class="cat-photo-overlay"><span class="eyebrow">EXPLORE</span><span class="category-title">${escapeHtml(category.name)}</span><span class="category-description">${escapeHtml(category.description || '')}</span></span>
    </button>`).join('');

  byId('homeCategoryTabs').innerHTML = [
    `<button class="pill-tab ${previewState.homeCategory === 'all' ? 'active' : ''}" data-home-category="all">All</button>`,
    ...categories.map((category) => `<button class="pill-tab ${previewState.homeCategory === category.name ? 'active' : ''}" data-home-category="${escapeHtml(category.name)}">${escapeHtml(category.name)}</button>`),
  ].join('');
  renderFilters();
}

function productCard(product) {
  const savings = Math.max(0, product.actualPrice - product.salePrice);
  return `
    <article class="product-card">
      <button class="product-thumb" data-product-id="${escapeHtml(product._id)}" aria-label="View ${escapeHtml(product.name)}">
        <img src="${escapeHtml(safeImage(product.image))}" alt="${escapeHtml(product.name)}" loading="lazy" />
        ${product.badge ? `<span class="edition-badge">${escapeHtml(product.badge)}</span>` : ''}
        ${product.discountPercent > 0 ? `<span class="disc-badge">-${Number(product.discountPercent)}%</span>` : ''}
      </button>
      <div class="product-body">
        <div class="outfit-meta-pills"><span class="prod-cat-tag">${escapeHtml(product.category)} • ${escapeHtml(product.gender || 'Unisex')}</span><span class="tier-pill ${product.priceTier === 'Medium' ? 'medium' : ''}">${escapeHtml(product.priceTier || 'Luxury')}</span></div>
        <button class="prod-title" data-product-id="${escapeHtml(product._id)}">${escapeHtml(product.name)}</button>
        <div class="price-row"><span class="sale-price">${money(product.salePrice)}</span>${product.discountPercent > 0 ? `<span class="actual-price">${money(product.actualPrice)}</span>` : ''}${savings ? `<span class="save-tag">Save ${money(savings)}</span>` : ''}</div>
        <button class="btn-gold-outline full" data-add-id="${escapeHtml(product._id)}">Add to Bag</button>
      </div>
    </article>`;
}

function renderHomeProducts() {
  const search = byId('globalSearchInput').value.trim().toLowerCase();
  const products = previewState.products.filter((product) => {
    const categoryMatch = previewState.homeCategory === 'all' || product.category === previewState.homeCategory;
    const searchMatch = !search || `${product.name} ${product.category} ${product.gender || ''}`.toLowerCase().includes(search);
    return categoryMatch && searchMatch;
  });
  byId('homeProductsGrid').innerHTML = products.length ? products.map(productCard).join('') : '<p class="muted-text">No pieces match your search.</p>';
}

function renderOutfits() {
  let outfits = previewState.products.filter((product) => product.category === 'Complete Outfits' || product.outfitItems.length);
  if (previewState.outfitGender !== 'all') outfits = outfits.filter((product) => product.gender === previewState.outfitGender);
  byId('homeOutfitsGrid').innerHTML = outfits.length ? outfits.map((product) => `
    <article class="outfit-card">
      <button class="outfit-photo" data-product-id="${escapeHtml(product._id)}" aria-label="View ${escapeHtml(product.name)}">
        <img src="${escapeHtml(safeImage(product.image))}" alt="${escapeHtml(product.name)}" loading="lazy" />
        ${product.discountPercent > 0 ? `<span class="disc-badge">-${Number(product.discountPercent)}%</span>` : ''}
      </button>
      <div class="outfit-body">
        <div><div class="outfit-meta-pills"><span class="tier-pill">${escapeHtml(product.gender || 'Unisex')}</span><span class="tier-pill ${product.priceTier === 'Medium' ? 'medium' : ''}">${escapeHtml(product.priceTier || 'Luxury')}</span></div>
          <button class="prod-title" data-product-id="${escapeHtml(product._id)}">${escapeHtml(product.name)}</button>
          <ul class="outfit-checklist">${(product.outfitItems || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
        </div>
        <div><div class="price-row"><span class="sale-price">${money(product.salePrice)}</span>${product.discountPercent > 0 ? `<span class="actual-price">${money(product.actualPrice)}</span>` : ''}</div><button class="btn-gold full" data-add-id="${escapeHtml(product._id)}">Add Complete Outfit to Bag</button></div>
      </div>
    </article>`).join('') : '<p class="muted-text">No outfits in this selection.</p>';
}

function renderFilters() {
  byId('sidebarCategoriesList').innerHTML = [
    `<label class="radio-row"><input type="radio" name="catFilter" value="all" ${previewState.filters.category === 'all' ? 'checked' : ''} /> All Departments</label>`,
    ...previewState.categories.map((category) => `<label class="radio-row"><input type="radio" name="catFilter" value="${escapeHtml(category.name)}" ${previewState.filters.category === category.name ? 'checked' : ''} /> ${escapeHtml(category.name)}</label>`),
  ].join('');
  document.querySelectorAll('input[name="genderFilter"]').forEach((input) => { input.checked = input.value === previewState.filters.gender; });
  document.querySelectorAll('input[name="tierFilter"]').forEach((input) => { input.checked = input.value === previewState.filters.tier; });
  document.querySelectorAll('input[name="discFilter"]').forEach((input) => { input.checked = Number(input.value) === Number(previewState.filters.discount); });
}

function renderCatalog() {
  const filters = previewState.filters;
  const query = filters.search.trim().toLowerCase();
  let products = previewState.products.filter((product) => {
    const text = `${product.name} ${product.category} ${product.gender || ''} ${product.description || ''}`.toLowerCase();
    return (filters.category === 'all' || product.category === filters.category)
      && (filters.gender === 'all' || product.gender === filters.gender)
      && (filters.tier === 'all' || product.priceTier === filters.tier)
      && (!query || text.includes(query))
      && (filters.min === '' || product.salePrice >= Number(filters.min))
      && (filters.max === '' || product.salePrice <= Number(filters.max))
      && product.discountPercent >= Number(filters.discount);
  });
  if (filters.sort === 'price-asc') products.sort((a, b) => a.salePrice - b.salePrice);
  if (filters.sort === 'price-desc') products.sort((a, b) => b.salePrice - a.salePrice);
  if (filters.sort === 'discount') products.sort((a, b) => b.discountPercent - a.discountPercent);
  byId('catalogCountLabel').textContent = `${products.length} piece${products.length === 1 ? '' : 's'}`;
  byId('catalogProductsGrid').innerHTML = products.length ? products.map(productCard).join('') : '<p class="muted-text">No pieces match these filters.</p>';
}

function openProductModal(id) {
  const product = previewState.products.find((item) => item._id === id);
  if (!product) return;
  const outfits = product.outfitItems && product.outfitItems.length
    ? `<div class="preview-outfit-list"><strong>Complete Outfit Includes:</strong><ul class="outfit-checklist">${product.outfitItems.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></div>`
    : '';
  byId('productModalContent').innerHTML = `
    <button class="close-x modal-close" data-close-modal aria-label="Close">✕</button>
    <div class="prod-modal-grid"><img src="${escapeHtml(safeImage(product.image))}" alt="${escapeHtml(product.name)}" />
      <div><span class="eyebrow">${escapeHtml(product.category)} • ${escapeHtml(product.gender || 'Unisex')} • ${escapeHtml(product.priceTier || 'Luxury')}</span>
        <h2>${escapeHtml(product.name)}</h2><p class="muted-text">${escapeHtml(product.description || '')}</p>${outfits}
        <div class="price-row"><span class="sale-price">${money(product.salePrice)}</span>${product.discountPercent > 0 ? `<span class="actual-price">${money(product.actualPrice)}</span><span class="disc-badge">-${Number(product.discountPercent)}% OFF</span>` : ''}</div>
        <p class="muted-text">Availability: <strong>${Number(product.stock) || 0} in ZAYRA Boutique</strong></p>
        <button class="btn-gold full" data-add-id="${escapeHtml(product._id)}">Add to ZAYRA Bag</button>
      </div>
    </div>`;
  byId('productModal').classList.remove('hidden');
}

function closeProductModal() {
  byId('productModal').classList.add('hidden');
}

function readPreviewCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('zayra_preview_cart') || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => previewState.products.some((product) => product._id === item.id))
      .map((item) => ({ id: item.id, quantity: Math.max(1, Math.min(99, Number(item.quantity) || 1)) }));
  } catch (_) {
    return [];
  }
}

function savePreviewCart() {
  try { localStorage.setItem('zayra_preview_cart', JSON.stringify(previewState.cart)); } catch (_) {}
  renderCart();
}

function addToBag(id) {
  if (!previewState.products.some((product) => product._id === id)) return;
  const item = previewState.cart.find((entry) => entry.id === id);
  if (item) item.quantity = Math.min(99, item.quantity + 1);
  else previewState.cart.push({ id, quantity: 1 });
  savePreviewCart();
  showToast('Added to your local preview bag.');
}

function renderCart() {
  const count = previewState.cart.reduce((total, item) => total + item.quantity, 0);
  byId('cartBadge').textContent = count;
  const entries = getCartEntries();
  byId('checkoutBtn').disabled = entries.length === 0;
  if (!entries.length) {
    byId('cartItemsContainer').innerHTML = '<p class="muted-text center" style="margin-top:40px;">Your ZAYRA Bag is empty.</p>';
    byId('cartSummaryRows').innerHTML = '';
    return;
  }
  byId('cartItemsContainer').innerHTML = entries.map((entry) => {
    return `<div class="cart-item"><img src="${escapeHtml(safeImage(entry.product.image))}" alt="${escapeHtml(entry.product.name)}" />
      <div style="flex:1;"><strong>${escapeHtml(entry.product.name)}</strong><div class="price-row"><span class="sale-price">${money(entry.product.salePrice)}</span></div>
      <div class="qty-row"><button class="qty-btn" data-cart-id="${escapeHtml(entry.id)}" data-cart-delta="-1" aria-label="Remove one">−</button><span>${entry.quantity}</span><button class="qty-btn" data-cart-id="${escapeHtml(entry.id)}" data-cart-delta="1" aria-label="Add one">+</button></div></div></div>`;
  }).join('');
  byId('cartSummaryRows').innerHTML = `<div class="summary-line"><span>Preview Total</span><strong>${money(cartTotal(entries))}</strong></div>`;
}

function getCartEntries() {
  return previewState.cart
    .map((item) => ({ ...item, product: previewState.products.find((product) => product._id === item.id) }))
    .filter((item) => item.product);
}

function cartTotal(entries) {
  return entries.reduce((total, entry) => total + entry.product.salePrice * entry.quantity, 0);
}

function renderCheckoutSummary() {
  const entries = getCartEntries();
  byId('checkoutSummaryItems').innerHTML = entries.map((entry) => `
    <div class="checkout-summary-item">
      <span>${escapeHtml(entry.product.name)} × ${entry.quantity}</span>
      <span>${money(entry.product.salePrice * entry.quantity)}</span>
    </div>`).join('');
  byId('checkoutTotal').textContent = money(cartTotal(entries));
}

function resetCheckoutDetails() {
  byId('checkoutForm').querySelectorAll('input').forEach((input) => { input.value = ''; });
}

function openCheckout() {
  if (!getCartEntries().length) return;
  toggleCart(false);
  resetCheckoutDetails();
  byId('checkoutFormPanel').classList.remove('hidden');
  byId('checkoutSuccess').classList.add('hidden');
  renderCheckoutSummary();
  byId('checkoutModal').classList.remove('hidden');
  byId('checkoutModal').setAttribute('aria-hidden', 'false');
  byId('checkoutForm').querySelector('input').focus();
}

function closeCheckout() {
  resetCheckoutDetails();
  byId('checkoutModal').classList.add('hidden');
  byId('checkoutModal').setAttribute('aria-hidden', 'true');
  byId('checkoutFormPanel').classList.remove('hidden');
  byId('checkoutSuccess').classList.add('hidden');
}

function placeDemoOrder() {
  const fields = Array.from(byId('checkoutForm').querySelectorAll('input'));
  if (fields.some((field) => !field.reportValidity())) return;
  const entries = getCartEntries();
  if (!entries.length) {
    closeCheckout();
    showToast('Your preview bag is empty.');
    return;
  }

  const orderId = `ZRY-DEMO-${Date.now().toString(36).slice(-5).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  previewState.demoOrder = {
    id: orderId,
    items: entries.map((entry) => ({ id: entry.id, quantity: entry.quantity })),
    total: cartTotal(entries),
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
  byId('demoOrderId').textContent = orderId;
  resetCheckoutDetails();
  byId('checkoutFormPanel').classList.add('hidden');
  byId('checkoutSuccess').classList.remove('hidden');
  previewState.cart = [];
  savePreviewCart();
}

function continueShopping() {
  closeCheckout();
  navigateTo('home');
}

function getSampleTrackingProduct() {
  return previewState.products.find((product) => product.category === 'Complete Outfits') || previewState.products[0];
}

function renderDemoTracking() {
  const sampleProduct = getSampleTrackingProduct();
  if (!sampleProduct) return;
  const order = previewState.demoOrder || {
    id: 'ZRY-TRACK-DEMO-001',
    items: [{ id: sampleProduct._id, quantity: 1 }],
    total: sampleProduct.salePrice,
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
  };
  const entries = order.items
    .map((item) => ({ ...item, product: previewState.products.find((product) => product._id === item.id) }))
    .filter((item) => item.product);
  const quantity = entries.reduce((count, entry) => count + entry.quantity, 0);

  byId('trackingProductName').textContent = entries.map((entry) => entry.product.name).join(', ');
  byId('trackingOrderId').textContent = order.id;
  byId('trackingOrderDate').textContent = order.date;
  byId('trackingQuantity').textContent = `${quantity} item${quantity === 1 ? '' : 's'}`;
  byId('trackingTotal').textContent = money(order.total);
  byId('trackingCurrentStatus').textContent = trackingStages[previewState.trackingIndex].title;
  byId('trackingTimeline').innerHTML = trackingStages.map((stage, index) => {
    const done = index < previewState.trackingIndex;
    const current = index === previewState.trackingIndex;
    const marker = done ? '✓' : current ? '•' : '';
    const time = done ? 'Demo update complete' : current ? 'Current demo status' : 'Awaiting demo update';
    return `<li class="tracking-step ${done ? 'done' : ''} ${current ? 'current' : ''}" ${current ? 'aria-current="step"' : ''}>
      <span class="tracking-step-marker" aria-hidden="true">${marker}</span>
      <span class="tracking-step-copy"><strong>${stage.title}</strong><small>${stage.description}</small></span>
      <span class="tracking-step-time">${time}</span>
    </li>`;
  }).join('');
  byId('advanceTrackingBtn').disabled = previewState.trackingIndex === trackingStages.length - 1;
  byId('advanceTrackingBtn').textContent = previewState.trackingIndex === trackingStages.length - 1
    ? 'Demo Delivered'
    : 'Simulate Next Update';
}

function advanceDemoTracking() {
  if (previewState.trackingIndex >= trackingStages.length - 1) {
    if (previewState.trackingTimer) clearInterval(previewState.trackingTimer);
    previewState.trackingTimer = null;
    return;
  }
  previewState.trackingIndex += 1;
  renderDemoTracking();
  if (previewState.trackingIndex === trackingStages.length - 1 && previewState.trackingTimer) {
    clearInterval(previewState.trackingTimer);
    previewState.trackingTimer = null;
  }
}

function openDemoTracking() {
  previewState.trackingIndex = 0;
  renderDemoTracking();
  byId('trackingModal').classList.remove('hidden');
  byId('trackingModal').setAttribute('aria-hidden', 'false');
  if (previewState.trackingTimer) clearInterval(previewState.trackingTimer);
  previewState.trackingTimer = setInterval(advanceDemoTracking, 5000);
}

function closeDemoTracking() {
  if (previewState.trackingTimer) clearInterval(previewState.trackingTimer);
  previewState.trackingTimer = null;
  byId('trackingModal').classList.add('hidden');
  byId('trackingModal').setAttribute('aria-hidden', 'true');
}

function changeBagQuantity(id, delta) {
  const item = previewState.cart.find((entry) => entry.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) previewState.cart = previewState.cart.filter((entry) => entry.id !== id);
  savePreviewCart();
}

function toggleCart(open) {
  byId('cartDrawer').classList.toggle('open', open);
  byId('cartBackdrop').classList.toggle('hidden', !open);
}

function moveSlide(delta) {
  const slides = document.querySelectorAll('.hero-slide');
  previewState.slideIndex = (previewState.slideIndex + delta + slides.length) % slides.length;
  slides.forEach((slide, index) => slide.classList.toggle('active', index === previewState.slideIndex));
  document.querySelectorAll('#sliderDots .dot').forEach((dot, index) => dot.classList.toggle('active', index === previewState.slideIndex));
}

function resetFilters() {
  previewState.filters = { category: 'all', gender: 'all', tier: 'all', search: '', min: '', max: '', discount: 0, sort: 'featured' };
  byId('sidebarSearchInput').value = '';
  byId('minPriceInput').value = '';
  byId('maxPriceInput').value = '';
  byId('sortSelect').value = 'featured';
  renderFilters();
  renderCatalog();
}

function bindEvents() {
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const productButton = target.closest('[data-product-id]');
    const addButton = target.closest('[data-add-id]');
    const categoryButton = target.closest('[data-category], [data-footer-category]');
    const cartButton = target.closest('[data-cart-id]');
    const homeTab = target.closest('[data-home-category]');
    const genderTab = target.closest('[data-outfit-gender]');
    const priceChip = target.closest('[data-price-min]');
    const slideDot = target.closest('[data-slide]');

    if (addButton) {
      addToBag(addButton.dataset.addId);
      if (addButton.closest('#productModal')) closeProductModal();
    } else if (productButton) openProductModal(productButton.dataset.productId);
    else if (categoryButton) goToProductsCategory(categoryButton.dataset.category || categoryButton.dataset.footerCategory);
    else if (cartButton) changeBagQuantity(cartButton.dataset.cartId, Number(cartButton.dataset.cartDelta));
    else if (homeTab) {
      previewState.homeCategory = homeTab.dataset.homeCategory;
      document.querySelectorAll('[data-home-category]').forEach((button) => button.classList.toggle('active', button === homeTab));
      renderHomeProducts();
    } else if (genderTab) {
      previewState.outfitGender = genderTab.dataset.outfitGender;
      document.querySelectorAll('[data-outfit-gender]').forEach((button) => button.classList.toggle('active', button === genderTab));
      renderOutfits();
    } else if (priceChip) {
      previewState.filters.min = priceChip.dataset.priceMin;
      previewState.filters.max = priceChip.dataset.priceMax;
      byId('minPriceInput').value = previewState.filters.min;
      byId('maxPriceInput').value = previewState.filters.max;
      renderCatalog();
    } else if (slideDot) {
      const next = Number(slideDot.dataset.slide);
      const current = previewState.slideIndex;
      moveSlide((next - current + 3) % 3);
    } else if (target.closest('[data-close-modal]')) closeProductModal();
  });

  byId('cartBtn').addEventListener('click', () => toggleCart(true));
  byId('trackDemoOrderBtn').addEventListener('click', openDemoTracking);
  byId('closeCartBtn').addEventListener('click', () => toggleCart(false));
  byId('cartBackdrop').addEventListener('click', () => toggleCart(false));
  byId('checkoutBtn').addEventListener('click', openCheckout);
  byId('closeCheckoutBtn').addEventListener('click', closeCheckout);
  byId('returnToBagBtn').addEventListener('click', () => {
    closeCheckout();
    toggleCart(true);
  });
  byId('placeDemoOrderBtn').addEventListener('click', placeDemoOrder);
  byId('trackPlacedDemoBtn').addEventListener('click', () => {
    closeCheckout();
    openDemoTracking();
  });
  byId('continueShoppingBtn').addEventListener('click', continueShopping);
  byId('checkoutModal').addEventListener('click', (event) => {
    if (event.target === byId('checkoutModal')) closeCheckout();
  });
  byId('closeTrackingBtn').addEventListener('click', closeDemoTracking);
  byId('advanceTrackingBtn').addEventListener('click', advanceDemoTracking);
  byId('trackingModal').addEventListener('click', (event) => {
    if (event.target === byId('trackingModal')) closeDemoTracking();
  });
  byId('productModal').addEventListener('click', (event) => { if (event.target === byId('productModal')) closeProductModal(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeProductModal();
      toggleCart(false);
      if (!byId('checkoutModal').classList.contains('hidden')) closeCheckout();
      if (!byId('trackingModal').classList.contains('hidden')) closeDemoTracking();
    }
  });

  byId('globalSearchInput').addEventListener('input', () => {
    const hasText = Boolean(byId('globalSearchInput').value);
    byId('clearSearchBtn').classList.toggle('hidden', !hasText);
    renderHomeProducts();
    previewState.filters.search = byId('globalSearchInput').value;
    renderCatalog();
  });
  byId('clearSearchBtn').addEventListener('click', () => {
    byId('globalSearchInput').value = '';
    byId('clearSearchBtn').classList.add('hidden');
    previewState.filters.search = '';
    renderHomeProducts();
    renderCatalog();
  });
  byId('sidebarSearchInput').addEventListener('input', (event) => { previewState.filters.search = event.target.value; renderCatalog(); });
  byId('sortSelect').addEventListener('change', (event) => { previewState.filters.sort = event.target.value; renderCatalog(); });
  byId('minPriceInput').addEventListener('input', (event) => { previewState.filters.min = event.target.value; renderCatalog(); });
  byId('maxPriceInput').addEventListener('input', (event) => { previewState.filters.max = event.target.value; renderCatalog(); });
  document.addEventListener('change', (event) => {
    if (event.target.name === 'catFilter') {
      previewState.filters.category = event.target.value;
      renderCatalog();
    }
  });
  document.querySelectorAll('input[name="genderFilter"]').forEach((input) => input.addEventListener('change', (event) => { previewState.filters.gender = event.target.value; renderCatalog(); }));
  document.querySelectorAll('input[name="tierFilter"]').forEach((input) => input.addEventListener('change', (event) => { previewState.filters.tier = event.target.value; renderCatalog(); }));
  document.querySelectorAll('input[name="discFilter"]').forEach((input) => input.addEventListener('change', (event) => { previewState.filters.discount = Number(event.target.value); renderCatalog(); }));
  byId('resetFiltersBtn').addEventListener('click', resetFilters);
}

async function initPreview() {
  bindEvents();
  try {
    const response = await fetch('/catalog.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('Catalog unavailable');
    const catalog = await response.json();
    previewState.categories = Array.isArray(catalog.categories) ? catalog.categories : [];
    previewState.products = Array.isArray(catalog.products) ? catalog.products : [];
    if (!previewState.products.length) throw new Error('Catalog is empty');
    previewState.cart = readPreviewCart();
    renderCategories();
    renderOutfits();
    renderHomeProducts();
    renderCatalog();
    renderCart();
    setInterval(() => moveSlide(1), 5500);
  } catch (_) {
    byId('homeProductsGrid').textContent = 'The preview collection is temporarily unavailable.';
    byId('catalogProductsGrid').textContent = 'The preview collection is temporarily unavailable.';
  }
}

window.navigateTo = navigateTo;
window.goToProductsCategory = goToProductsCategory;
window.goToProductsGender = goToProductsGender;
window.moveSlide = moveSlide;
document.addEventListener('DOMContentLoaded', initPreview);
