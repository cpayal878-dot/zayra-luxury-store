const state = {
  token: localStorage.getItem('zayra_token') || null,
  user: JSON.parse(localStorage.getItem('zayra_user') || 'null'),
  cart: JSON.parse(localStorage.getItem('zayra_cart') || '[]'),
  categories: [],
  products: [],
  homeFilterCategory: 'all',
  outfitGenderFilter: 'all',
  catalogFilters: {
    category: 'all',
    gender: 'all',
    priceTier: 'all',
    search: '',
    minPrice: '',
    maxPrice: '',
    minDiscount: '',
    sort: 'featured',
  },
  slideIndex: 0,
  slideTimer: null,
};

const inr = (num) => '₹' + Number(num || 0).toLocaleString('en-IN');

function showToast(msg) {
  const stack = document.getElementById('toastStack');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

async function api(url, options = {}) {
  const headers = options.headers ? { ...options.headers } : {};
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ==================== NAVIGATION ====================
function navigateTo(viewName) {
  if (viewName === 'admin' && state.user?.role !== 'admin') {
    showToast('Please sign in as Owner (Payal Chauhan) to open the Admin Panel.');
    openModal('authModal');
    return;
  }

  document.querySelectorAll('.page-view').forEach((v) => v.classList.remove('active'));
  document.getElementById(`view-${viewName}`)?.classList.add('active');

  document.querySelectorAll('.nav-link').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === viewName);
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (viewName === 'products') renderCatalogView();
  if (viewName === 'orders') loadMyOrders();
  if (viewName === 'admin') loadAdminDashboard();
}

function goToProductsCategory(catName) {
  state.catalogFilters.category = catName;
  state.catalogFilters.gender = 'all';
  navigateTo('products');
  renderSidebarCategories();
  fetchFilteredCatalog();
}

function goToProductsGender(gender) {
  state.catalogFilters.gender = gender;
  state.catalogFilters.category = 'all';
  navigateTo('products');
  const radio = document.querySelector(`input[name="genderFilter"][value="${gender}"]`);
  if (radio) radio.checked = true;
  renderSidebarCategories();
  fetchFilteredCatalog();
}

// ==================== 3-BANNER SLIDER ====================
function initSlider() {
  updateSlideUI();
  if (state.slideTimer) clearInterval(state.slideTimer);
  state.slideTimer = setInterval(() => moveSlide(1), 5500);
}

function moveSlide(delta) {
  const slides = document.querySelectorAll('.hero-slide');
  state.slideIndex = (state.slideIndex + delta + slides.length) % slides.length;
  updateSlideUI();
}

function goToSlide(idx) {
  state.slideIndex = idx;
  updateSlideUI();
}

function updateSlideUI() {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('#sliderDots .dot');
  slides.forEach((s, i) => s.classList.toggle('active', i === state.slideIndex));
  dots.forEach((d, i) => d.classList.toggle('active', i === state.slideIndex));
}

// ==================== STORE DATA LOADING ====================
async function refreshStorefront() {
  const [cats, prods] = await Promise.all([
    api('/api/categories'),
    api('/api/products'),
  ]);
  state.categories = cats;
  state.products = prods;
  renderHomeCategories();
  renderHomeOutfits();
  renderHomeProducts();
  renderSidebarCategories();
  fetchFilteredCatalog();
}

function renderHomeCategories() {
  const grid = document.getElementById('homeCategoriesGrid');
  const tabs = document.getElementById('homeCategoryTabs');

  if (!state.categories.length) {
    grid.innerHTML = '<p class="muted-text">No active categories currently.</p>';
  } else {
    grid.innerHTML = state.categories
      .map(
        (c) => `
      <div class="cat-photo-card" onclick="goToProductsCategory('${escapeHtml(c.name)}')">
        <img src="${escapeHtml(c.image || '/images/prod-trench.jpg')}" alt="${escapeHtml(c.name)}" />
        <div class="cat-photo-overlay">
          <span class="eyebrow" style="margin-bottom:4px;">EXPLORE</span>
          <h3>${escapeHtml(c.name)}</h3>
          <p>${escapeHtml(c.description || '')}</p>
        </div>
      </div>`
      )
      .join('');
  }

  tabs.innerHTML = [
    `<button class="pill-tab ${state.homeFilterCategory === 'all' ? 'active' : ''}" onclick="setHomeCategoryFilter('all')">All</button>`,
    ...state.categories.map(
      (c) =>
        `<button class="pill-tab ${state.homeFilterCategory === c.name ? 'active' : ''}" onclick="setHomeCategoryFilter('${escapeHtml(c.name)}')">${escapeHtml(c.name)}</button>`
    ),
  ].join('');
}

function setHomeCategoryFilter(catName) {
  state.homeFilterCategory = catName;
  renderHomeCategories();
  renderHomeProducts();
}

function setOutfitGenderFilter(gender) {
  state.outfitGenderFilter = gender;
  document.querySelectorAll('[data-outfit-gender]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.outfitGender === gender);
  });
  renderHomeOutfits();
}

function renderHomeOutfits() {
  const grid = document.getElementById('homeOutfitsGrid');
  let outfits = state.products.filter(
    (p) => p.category.toLowerCase() === 'complete outfits' || (p.outfitItems && p.outfitItems.length > 0)
  );
  if (state.outfitGenderFilter !== 'all') {
    outfits = outfits.filter((o) => (o.gender || '').toLowerCase() === state.outfitGenderFilter.toLowerCase());
  }

  if (!outfits.length) {
    grid.innerHTML = '<p class="muted-text">No complete outfits found for this selection.</p>';
    return;
  }

  grid.innerHTML = outfits
    .map(
      (o) => `
    <article class="outfit-card">
      <div class="outfit-photo" onclick="openProductModal('${o._id}')">
        <img src="${escapeHtml(o.image)}" alt="${escapeHtml(o.name)}" />
        ${o.discountPercent > 0 ? `<span class="disc-badge">-${o.discountPercent}%</span>` : ''}
      </div>
      <div class="outfit-body">
        <div>
          <div class="outfit-meta-pills">
            <span class="tier-pill">${escapeHtml(o.gender || 'Unisex')}</span>
            <span class="tier-pill ${o.priceTier === 'Medium' ? 'medium' : ''}">${o.priceTier === 'Medium' ? 'Medium Range' : 'Luxury Premium'}</span>
          </div>
          <h3 class="prod-title" onclick="openProductModal('${o._id}')">${escapeHtml(o.name)}</h3>
          <ul class="outfit-checklist">
            ${(o.outfitItems || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
          </ul>
        </div>
        <div>
          <div class="price-row" style="margin-bottom:10px;">
            <span class="sale-price">${inr(o.salePrice)}</span>
            ${o.discountPercent > 0 ? `<span class="actual-price">${inr(o.actualPrice)}</span>` : ''}
          </div>
          <button class="btn-gold full" onclick="addToCart('${o._id}')">Add Complete Outfit to Bag</button>
        </div>
      </div>
    </article>`
    )
    .join('');
}

function renderHomeProducts() {
  const grid = document.getElementById('homeProductsGrid');
  const q = document.getElementById('globalSearchInput').value.trim().toLowerCase();

  let list = state.products;
  if (state.homeFilterCategory !== 'all') {
    list = list.filter((p) => p.category.toLowerCase() === state.homeFilterCategory.toLowerCase());
  }
  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.gender || '').toLowerCase().includes(q)
    );
  }

  grid.innerHTML = list.length
    ? list.map(productCardHTML).join('')
    : '<p class="muted-text">No pieces match your search.</p>';
}

function productCardHTML(p) {
  const savings = Math.max(0, p.actualPrice - p.salePrice);
  return `
    <article class="product-card">
      <div class="product-thumb" onclick="openProductModal('${p._id}')">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
        ${p.badge ? `<span class="edition-badge">${escapeHtml(p.badge)}</span>` : ''}
        ${p.discountPercent > 0 ? `<span class="disc-badge">-${p.discountPercent}%</span>` : ''}
      </div>
      <div class="product-body">
        <div class="outfit-meta-pills">
          <span class="prod-cat-tag" style="margin:0;">${escapeHtml(p.category)} • ${escapeHtml(p.gender || 'Women')}</span>
          <span class="tier-pill ${p.priceTier === 'Medium' ? 'medium' : ''}">${escapeHtml(p.priceTier || 'Luxury')}</span>
        </div>
        <h3 class="prod-title" onclick="openProductModal('${p._id}')">${escapeHtml(p.name)}</h3>
        <div class="price-row">
          <span class="sale-price">${inr(p.salePrice)}</span>
          ${p.discountPercent > 0 ? `<span class="actual-price">${inr(p.actualPrice)}</span>` : ''}
          ${savings > 0 ? `<span class="save-tag">Save ${inr(savings)}</span>` : ''}
        </div>
        <button class="btn-gold-outline full" onclick="addToCart('${p._id}')">Add to Bag</button>
      </div>
    </article>`;
}

// ==================== PRODUCT PAGE + SIDEBAR FILTERS ====================
function renderCatalogView() {
  renderSidebarCategories();
  fetchFilteredCatalog();
}

function renderSidebarCategories() {
  const listEl = document.getElementById('sidebarCategoriesList');
  const options = [
    `<label class="radio-row"><input type="radio" name="catFilter" value="all" ${state.catalogFilters.category === 'all' ? 'checked' : ''} onchange="onSidebarCatChange('all')" /> All Departments</label>`,
    ...state.categories.map(
      (c) =>
        `<label class="radio-row"><input type="radio" name="catFilter" value="${escapeHtml(c.name)}" ${state.catalogFilters.category.toLowerCase() === c.name.toLowerCase() ? 'checked' : ''} onchange="onSidebarCatChange('${escapeHtml(c.name)}')" /> ${escapeHtml(c.name)}</label>`
    ),
  ];
  listEl.innerHTML = options.join('');
}

function onSidebarCatChange(cat) {
  state.catalogFilters.category = cat;
  fetchFilteredCatalog();
}

function applyPricePreset(min, max) {
  document.getElementById('minPriceInput').value = min;
  document.getElementById('maxPriceInput').value = max;
  state.catalogFilters.minPrice = min;
  state.catalogFilters.maxPrice = max;
  fetchFilteredCatalog();
}

function resetFilters() {
  state.catalogFilters = {
    category: 'all',
    gender: 'all',
    priceTier: 'all',
    search: '',
    minPrice: '',
    maxPrice: '',
    minDiscount: '',
    sort: 'featured',
  };
  document.getElementById('sidebarSearchInput').value = '';
  document.getElementById('minPriceInput').value = '';
  document.getElementById('maxPriceInput').value = '';
  document.getElementById('sortSelect').value = 'featured';
  document.querySelector('input[name="genderFilter"][value="all"]').checked = true;
  document.querySelector('input[name="tierFilter"][value="all"]').checked = true;
  document.querySelector('input[name="discFilter"][value=""]').checked = true;
  renderSidebarCategories();
  fetchFilteredCatalog();
}

async function fetchFilteredCatalog() {
  const params = new URLSearchParams();
  if (state.catalogFilters.category && state.catalogFilters.category !== 'all') {
    params.set('category', state.catalogFilters.category);
  }
  if (state.catalogFilters.gender && state.catalogFilters.gender !== 'all') {
    params.set('gender', state.catalogFilters.gender);
  }
  if (state.catalogFilters.priceTier && state.catalogFilters.priceTier !== 'all') {
    params.set('priceTier', state.catalogFilters.priceTier);
  }
  if (state.catalogFilters.search) params.set('search', state.catalogFilters.search);
  if (state.catalogFilters.minPrice !== '') params.set('minPrice', state.catalogFilters.minPrice);
  if (state.catalogFilters.maxPrice !== '') params.set('maxPrice', state.catalogFilters.maxPrice);
  if (state.catalogFilters.minDiscount !== '') params.set('minDiscount', state.catalogFilters.minDiscount);
  if (state.catalogFilters.sort) params.set('sort', state.catalogFilters.sort);

  const list = await api(`/api/products?${params.toString()}`);
  document.getElementById('catalogCountLabel').textContent = `${list.length} piece${list.length === 1 ? '' : 's'}`;
  const grid = document.getElementById('catalogProductsGrid');
  grid.innerHTML = list.length
    ? list.map(productCardHTML).join('')
    : '<p class="muted-text">No pieces matched your sidebar filters.</p>';
}

// ==================== PRODUCT DETAIL MODAL ====================
function openProductModal(id) {
  const p = state.products.find((item) => item._id === id);
  if (!p) return;
  const outfitBlock =
    p.outfitItems && p.outfitItems.length
      ? `<div style="margin:12px 0;padding:12px;background:var(--surface-2);border:1px solid var(--border-soft);border-radius:10px;">
           <strong style="font-size:12px;color:var(--gold);letter-spacing:0.1em;text-transform:uppercase;">Complete Outfit Includes:</strong>
           <ul class="outfit-checklist" style="margin-bottom:0;">
             ${p.outfitItems.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}
           </ul>
         </div>`
      : '';

  const content = document.getElementById('productModalContent');
  content.innerHTML = `
    <button class="close-x modal-close" onclick="closeModal('productModal')">✕</button>
    <div class="prod-modal-grid">
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" />
      <div>
        <span class="eyebrow">${escapeHtml(p.category)} • ${escapeHtml(p.gender || 'Women')} • ${escapeHtml(p.priceTier || 'Luxury')}</span>
        <h2 style="font-family:var(--font-serif);font-size:32px;margin-bottom:10px;">${escapeHtml(p.name)}</h2>
        <p class="muted-text">${escapeHtml(p.description || '')}</p>
        ${outfitBlock}
        <div class="price-row" style="margin:18px 0;">
          <span class="sale-price" style="font-size:26px;">${inr(p.salePrice)}</span>
          ${p.discountPercent > 0 ? `<span class="actual-price">${inr(p.actualPrice)}</span>` : ''}
          ${p.discountPercent > 0 ? `<span class="disc-badge" style="position:static;">-${p.discountPercent}% OFF</span>` : ''}
        </div>
        <p class="muted-text">Availability: <strong style="color:var(--gold-light);">${p.stock} in ZAYRA Boutique</strong></p>
        <button class="btn-gold full" style="margin-top:16px;" onclick="addToCart('${p._id}'); closeModal('productModal');">Add to ZAYRA Bag</button>
      </div>
    </div>`;
  openModal('productModal');
}

// ==================== CART & CHECKOUT ====================
function saveCart() {
  localStorage.setItem('zayra_cart', JSON.stringify(state.cart));
  renderCart();
}

function addToCart(productId) {
  const p = state.products.find((x) => x._id === productId);
  if (!p) return;
  const existing = state.cart.find((c) => c.productId === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({
      productId: p._id,
      name: p.name,
      image: p.image,
      actualPrice: p.actualPrice,
      salePrice: p.salePrice,
      quantity: 1,
    });
  }
  saveCart();
  showToast(`Added "${p.name}" to your ZAYRA bag.`);
  toggleCart(true);
}

function changeCartQty(idx, delta) {
  state.cart[idx].quantity += delta;
  if (state.cart[idx].quantity <= 0) state.cart.splice(idx, 1);
  saveCart();
}

function renderCart() {
  const count = state.cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('cartBadge').textContent = count;

  const body = document.getElementById('cartItemsContainer');
  const summary = document.getElementById('cartSummaryRows');

  if (!state.cart.length) {
    body.innerHTML = '<p class="muted-text center" style="margin-top:40px;">Your ZAYRA Bag is empty.</p>';
    summary.innerHTML = '';
    return;
  }

  let actualTotal = 0;
  let saleTotal = 0;

  body.innerHTML = state.cart
    .map((item, idx) => {
      actualTotal += item.actualPrice * item.quantity;
      saleTotal += item.salePrice * item.quantity;
      return `
        <div class="cart-item">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
          <div style="flex:1;">
            <strong style="font-size:13px;">${escapeHtml(item.name)}</strong>
            <div class="price-row" style="margin:4px 0;">
              <span class="sale-price" style="font-size:14px;">${inr(item.salePrice)}</span>
              ${item.actualPrice > item.salePrice ? `<span class="actual-price" style="font-size:11px;">${inr(item.actualPrice)}</span>` : ''}
            </div>
            <div class="qty-row">
              <button class="qty-btn" onclick="changeCartQty(${idx}, -1)">−</button>
              <span>${item.quantity}</span>
              <button class="qty-btn" onclick="changeCartQty(${idx}, 1)">+</button>
            </div>
          </div>
        </div>`;
    })
    .join('');

  const savings = actualTotal - saleTotal;
  summary.innerHTML = `
    <div class="summary-line"><span>Actual Total</span><span>${inr(actualTotal)}</span></div>
    <div class="summary-line" style="color:var(--success);"><span>Atelier Discount</span><span>-${inr(savings)}</span></div>
    <div class="summary-line" style="font-size:16px;font-weight:700;color:var(--gold-light);margin-top:4px;"><span>Sale Total</span><span>${inr(saleTotal)}</span></div>
  `;
}

function toggleCart(open) {
  document.getElementById('cartDrawer').classList.toggle('open', open);
  document.getElementById('cartBackdrop').classList.toggle('hidden', !open);
}

function openCheckout() {
  if (!state.cart.length) return showToast('Your bag is empty.');
  if (!state.token) {
    toggleCart(false);
    showToast('Please sign in first to place your order.');
    openModal('authModal');
    return;
  }
  toggleCart(false);
  document.getElementById('chkName').value = state.user?.name || '';
  document.getElementById('chkEmail').value = state.user?.email || '';
  document.getElementById('chkPhone').value = state.user?.phone || '+91 98110 44556';
  const total = state.cart.reduce((s, i) => s + i.salePrice * i.quantity, 0);
  document.getElementById('checkoutTotalPreview').innerHTML = `Payable Sale Total: <strong style="color:var(--gold-light);">${inr(total)}</strong>`;
  openModal('checkoutModal');
}

// ==================== AUTH & TOKEN ====================
function updateAuthUI() {
  const authBtn = document.getElementById('authBtn');
  const adminNav = document.getElementById('navAdminBtn');
  if (state.user && state.token) {
    authBtn.textContent = `${state.user.name.split(' ')[0]} • Logout`;
    adminNav.classList.toggle('hidden', state.user.role !== 'admin');
    loadNotifications();
  } else {
    authBtn.textContent = 'Login';
    adminNav.classList.add('hidden');
  }
}

function handleAuthButtonClick() {
  if (state.token && state.user) {
    state.token = null;
    state.user = null;
    localStorage.removeItem('zayra_token');
    localStorage.removeItem('zayra_user');
    updateAuthUI();
    navigateTo('home');
    showToast('Signed out securely.');
  } else {
    openModal('authModal');
  }
}

function switchAuthMode(mode) {
  const isLogin = mode === 'login';
  document.getElementById('tabLoginBtn').classList.toggle('active', isLogin);
  document.getElementById('tabRegisterBtn').classList.toggle('active', !isLogin);
  document.getElementById('loginForm').classList.toggle('hidden', !isLogin);
  document.getElementById('registerForm').classList.toggle('hidden', isLogin);
}

function fillDemoCreds(role) {
  if (role === 'admin') {
    document.getElementById('loginEmail').value = 'payal@zayra.luxury';
    document.getElementById('loginPassword').value = 'Admin@123';
  } else {
    document.getElementById('loginEmail').value = 'customer@zayra.luxury';
    document.getElementById('loginPassword').value = 'User@123';
  }
}

function storeSession(data) {
  state.token = data.token;
  state.user = data.user;
  localStorage.setItem('zayra_token', data.token);
  localStorage.setItem('zayra_user', JSON.stringify(data.user));
  updateAuthUI();
  closeModal('authModal');
  showToast(`Welcome, ${data.user.name}! Token active.`);
  if (data.user.role === 'admin') navigateTo('admin');
}

// ==================== ORDER TRACKING ====================
async function loadMyOrders() {
  const container = document.getElementById('ordersContainer');
  if (!state.token) {
    container.innerHTML = `<div class="admin-card center"><p class="muted-text">Sign in to track your live ZAYRA orders.</p><button class="btn-gold" onclick="openModal('authModal')">Sign In</button></div>`;
    return;
  }
  const list = await api('/api/orders/my');
  if (!list.length) {
    container.innerHTML = '<div class="admin-card center"><p class="muted-text">No orders yet. Explore our Complete Outfits, Clothes, Heels, Makeup &amp; Perfumes!</p></div>';
    return;
  }

  const stages = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
  container.innerHTML = list
    .map((ord) => {
      const currIdx = stages.indexOf(ord.stage);
      return `
        <article class="order-card">
          <div class="order-top">
            <div>
              <span class="eyebrow">ORDER ${escapeHtml(ord.orderNumber)}</span>
              <h3>${inr(ord.totalSale)} <small style="font-size:13px;color:var(--muted);">(${ord.items.length} item${ord.items.length > 1 ? 's' : ''})</small></h3>
            </div>
            <div style="text-align:right;">
              <div style="color:var(--gold-light);font-weight:600;">Stage: ${escapeHtml(ord.stage)}</div>
              <small class="muted-text">Alerts → ${escapeHtml(ord.customerEmail)} | ${escapeHtml(ord.customerPhone)}</small>
            </div>
          </div>
          <div class="stage-stepper">
            ${stages
              .map(
                (st, i) => `
              <div class="stage-step ${i <= currIdx ? 'done' : ''} ${i === currIdx ? 'current' : ''}">
                ${i <= currIdx ? '✓ ' : ''}${st}
              </div>`
              )
              .join('')}
          </div>
          <div class="muted-text">Delivering to: ${escapeHtml(ord.shippingAddress)}</div>
        </article>`;
    })
    .join('');
}

// ==================== NOTIFICATIONS ====================
async function loadNotifications() {
  if (!state.token) return;
  try {
    const list = await api('/api/notifications');
    const badge = document.getElementById('notifBadge');
    const unread = list.filter((n) => !n.read).length;
    badge.textContent = unread;
    badge.classList.toggle('hidden', unread === 0);

    const html = list.length
      ? list
          .map(
            (n) => `
        <div class="notif-item">
          <strong>${n.channel === 'phone' ? '📱' : '📧 📱'} ${escapeHtml(n.title)}</strong>
          <p>${escapeHtml(n.message)}</p>
          <small>${escapeHtml(n.recipientEmail)} • ${escapeHtml(n.recipientPhone)} • ${new Date(n.createdAt).toLocaleString()}</small>
        </div>`
          )
          .join('')
      : '<p class="muted-text">No notifications yet.</p>';

    document.getElementById('notifModalList').innerHTML = html;
    const adminLog = document.getElementById('adminNotifLog');
    if (adminLog) adminLog.innerHTML = html;
  } catch (_err) {}
}

// ==================== ADMIN PANEL ====================
function switchAdminTab(tabName) {
  document.querySelectorAll('.admin-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
  document.querySelectorAll('.admin-panel-tab').forEach((p) => p.classList.toggle('active', p.id === `admin-tab-${tabName}`));
}

async function loadAdminDashboard() {
  if (state.user?.role !== 'admin') return;
  const [health, sales, cats, prods, allOrders] = await Promise.all([
    api('/api/health'),
    api('/api/sales'),
    api('/api/categories?all=true'),
    api('/api/products?admin=true'),
    api('/api/orders'),
  ]);

  document.getElementById('dbStatusPill').textContent = `DB: ${health.engine}`;
  renderSalesSection(sales);
  renderAdminCategories(cats);
  renderAdminProducts(prods);
  renderAdminOrders(allOrders);
  loadNotifications();
}

function renderSalesSection(sales) {
  document.getElementById('salesKpiGrid').innerHTML = `
    <div class="kpi-card"><span>Total Revenue</span><strong>${inr(sales.totalRevenue)}</strong></div>
    <div class="kpi-card"><span>Total Orders</span><strong>${sales.totalOrders}</strong></div>
    <div class="kpi-card"><span>Avg Order Value</span><strong>${inr(sales.avgOrderValue)}</strong></div>
    <div class="kpi-card"><span>Client Savings Given</span><strong>${inr(sales.totalDiscountSaved)}</strong></div>
  `;

  const entries = Object.entries(sales.categoryRevenue || {});
  const maxVal = Math.max(1, ...entries.map(([, v]) => v));
  document.getElementById('categorySalesChart').innerHTML = entries.length
    ? entries
        .map(
          ([cat, val]) => `
        <div>
          <div class="bar-row-label"><span>${escapeHtml(cat)}</span><strong style="color:var(--gold-light);">${inr(val)}</strong></div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((val / maxVal) * 100)}%"></div></div>
        </div>`
        )
        .join('')
    : '<p class="muted-text">No sales recorded yet.</p>';

  const stages = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
  document.getElementById('stageFunnelChart').innerHTML = stages
    .map(
      (s) => `
      <div class="funnel-box">
        <strong>${sales.stageCounts?.[s] || 0}</strong>
        <span>${s}</span>
      </div>`
    )
    .join('');

  document.getElementById('recentSalesTable').innerHTML = `
    <table class="luxury-table">
      <thead><tr><th>Order #</th><th>Client</th><th>Stage</th><th>Sale Total</th></tr></thead>
      <tbody>
        ${(sales.recentOrders || [])
          .map(
            (o) => `<tr>
              <td><strong>${escapeHtml(o.orderNumber)}</strong></td>
              <td>${escapeHtml(o.customerName)}</td>
              <td>${escapeHtml(o.stage)}</td>
              <td style="color:var(--gold-light);font-weight:600;">${inr(o.totalSale)}</td>
            </tr>`
          )
          .join('')}
      </tbody>
    </table>`;
}

function renderAdminCategories(cats) {
  const select = document.getElementById('prodCategory');
  select.innerHTML = cats.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join('');

  document.getElementById('adminCategoriesList').innerHTML = cats
    .map(
      (c) => `
      <div class="admin-cat-item">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="${escapeHtml(c.image || '/images/prod-trench.jpg')}" alt="${escapeHtml(c.name)}" style="width:44px;height:44px;border-radius:8px;object-fit:cover;" />
          <div>
            <strong>${escapeHtml(c.name)}</strong>
            <div class="muted-text" style="margin:0;">${escapeHtml(c.description || '')}</div>
          </div>
        </div>
        <div class="cat-actions">
          <button class="toggle-btn ${c.active ? 'on' : 'off'}" onclick="toggleCategory('${c._id}')">
            ${c.active ? '✓ Active' : '✕ Hidden'}
          </button>
          <button class="btn-danger-sm" onclick="deleteCategory('${c._id}')">Remove</button>
        </div>
      </div>`
    )
    .join('');
}

async function toggleCategory(id) {
  await api(`/api/categories/${id}/toggle`, { method: 'PATCH' });
  showToast('Category visibility updated.');
  await Promise.all([loadAdminDashboard(), refreshStorefront()]);
}

async function deleteCategory(id) {
  await api(`/api/categories/${id}`, { method: 'DELETE' });
  showToast('Category removed.');
  await Promise.all([loadAdminDashboard(), refreshStorefront()]);
}

function renderAdminProducts(prods) {
  document.getElementById('adminProdCount').textContent = `${prods.length} products`;
  document.getElementById('adminProductsTable').innerHTML = `
    <table class="luxury-table">
      <thead>
        <tr>
          <th>Product</th>
          <th>Category</th>
          <th>For / Tier</th>
          <th>Actual (Act)</th>
          <th>Discount</th>
          <th>Sale Price</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${prods
          .map(
            (p) => `
          <tr>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td>${escapeHtml(p.category)}</td>
            <td>${escapeHtml(p.gender || 'Women')} • ${escapeHtml(p.priceTier || 'Luxury')}</td>
            <td>${inr(p.actualPrice)}</td>
            <td>${p.discountPercent}%</td>
            <td style="color:var(--gold-light);font-weight:700;">${inr(p.salePrice)}</td>
            <td><button class="btn-danger-sm" onclick="removeSingleProduct('${p._id}')">Remove</button></td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>`;
}

async function removeSingleProduct(id) {
  await api(`/api/products/${id}`, { method: 'DELETE' });
  showToast('Product removed from catalog.');
  await Promise.all([loadAdminDashboard(), refreshStorefront()]);
}

async function uploadBulkExcel() {
  const input = document.getElementById('excelFileInput');
  const file = input.files[0];
  if (!file) return showToast('Please select an Excel (.xlsx or .csv) file first.');

  const formData = new FormData();
  formData.append('file', file);

  try {
    const res = await api('/api/products/bulk-excel', { method: 'POST', body: formData });
    const box = document.getElementById('excelUploadResult');
    box.textContent = `Successfully imported ${res.importedCount} products from Excel into ZAYRA catalog!`;
    box.classList.remove('hidden');
    input.value = '';
    showToast(`Imported ${res.importedCount} products!`);
    await Promise.all([loadAdminDashboard(), refreshStorefront()]);
  } catch (err) {
    showToast(err.message);
  }
}

function renderAdminOrders(allOrders) {
  const stages = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
  document.getElementById('adminOrdersList').innerHTML = allOrders.length
    ? allOrders
        .map(
          (o) => `
      <div class="admin-order-row">
        <div>
          <strong>${escapeHtml(o.orderNumber)} — ${escapeHtml(o.customerName)}</strong>
          <div class="muted-text" style="margin:4px 0 0;">
            ${inr(o.totalSale)} • 📧 ${escapeHtml(o.customerEmail)} • 📱 ${escapeHtml(o.customerPhone)}
          </div>
        </div>
        <div class="stage-control">
          <select class="luxury-select" id="stageSelect-${o._id}">
            ${stages.map((s) => `<option value="${s}" ${o.stage === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <button class="btn-gold-outline" onclick="updateOrderStage('${o._id}')">Update Stage</button>
        </div>
      </div>`
        )
        .join('')
    : '<p class="muted-text">No customer orders placed yet.</p>';
}

async function updateOrderStage(orderId) {
  const stage = document.getElementById(`stageSelect-${orderId}`).value;
  await api(`/api/orders/${orderId}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ stage }),
  });
  showToast(`Order moved to "${stage}" & Email/SMS notification dispatched!`);
  await loadAdminDashboard();
}

// ==================== MODALS & HELPERS ====================
function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
  if (id === 'notifModal' && state.token) {
    api('/api/notifications/read-all', { method: 'POST' }).then(() => loadNotifications());
  }
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ==================== EVENT WIRING ====================
function wireEvents() {
  const searchInput = document.getElementById('globalSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    clearBtn.classList.toggle('hidden', !val);
    state.catalogFilters.search = val;
    renderHomeProducts();
    if (document.getElementById('view-products').classList.contains('active')) {
      fetchFilteredCatalog();
    }
  });
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.classList.add('hidden');
    state.catalogFilters.search = '';
    renderHomeProducts();
    fetchFilteredCatalog();
  });

  document.getElementById('sidebarSearchInput').addEventListener('input', (e) => {
    state.catalogFilters.search = e.target.value;
    fetchFilteredCatalog();
  });
  document.getElementById('minPriceInput').addEventListener('input', (e) => {
    state.catalogFilters.minPrice = e.target.value;
    fetchFilteredCatalog();
  });
  document.getElementById('maxPriceInput').addEventListener('input', (e) => {
    state.catalogFilters.maxPrice = e.target.value;
    fetchFilteredCatalog();
  });
  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.catalogFilters.sort = e.target.value;
    fetchFilteredCatalog();
  });
  document.querySelectorAll('input[name="genderFilter"]').forEach((r) => {
    r.addEventListener('change', (e) => {
      state.catalogFilters.gender = e.target.value;
      fetchFilteredCatalog();
    });
  });
  document.querySelectorAll('input[name="tierFilter"]').forEach((r) => {
    r.addEventListener('change', (e) => {
      state.catalogFilters.priceTier = e.target.value;
      fetchFilteredCatalog();
    });
  });
  document.querySelectorAll('input[name="discFilter"]').forEach((r) => {
    r.addEventListener('change', (e) => {
      state.catalogFilters.minDiscount = e.target.value;
      fetchFilteredCatalog();
    });
  });

  const calcPreview = () => {
    const act = Number(document.getElementById('prodActual').value || 0);
    const disc = Number(document.getElementById('prodDiscount').value || 0);
    const sale = Math.round(act * (1 - Math.min(95, Math.max(0, disc)) / 100));
    document.getElementById('prodSalePreview').value = inr(sale);
  };
  document.getElementById('prodActual').addEventListener('input', calcPreview);
  document.getElementById('prodDiscount').addEventListener('input', calcPreview);

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('loginEmail').value,
          password: document.getElementById('loginPassword').value,
        }),
      });
      storeSession(data);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('regName').value,
          email: document.getElementById('regEmail').value,
          phone: document.getElementById('regPhone').value,
          password: document.getElementById('regPassword').value,
        }),
      });
      storeSession(data);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const ord = await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: document.getElementById('chkName').value,
          customerEmail: document.getElementById('chkEmail').value,
          customerPhone: document.getElementById('chkPhone').value,
          shippingAddress: document.getElementById('chkAddress').value,
          items: state.cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        }),
      });
      state.cart = [];
      saveCart();
      closeModal('checkoutModal');
      showToast(`Order ${ord.orderNumber} confirmed! Email & SMS alert sent.`);
      loadNotifications();
      navigateTo('orders');
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('addCategoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('newCatName').value,
          description: document.getElementById('newCatDesc').value,
          image: document.getElementById('newCatImage').value,
        }),
      });
      e.target.reset();
      showToast('Category created!');
      await Promise.all([loadAdminDashboard(), refreshStorefront()]);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('addProductForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('prodName').value,
          category: document.getElementById('prodCategory').value,
          gender: document.getElementById('prodGender').value,
          priceTier: document.getElementById('prodTier').value,
          outfitItems: document.getElementById('prodOutfitItems').value,
          stock: document.getElementById('prodStock').value,
          actualPrice: document.getElementById('prodActual').value,
          discountPercent: document.getElementById('prodDiscount').value,
          image: document.getElementById('prodImage').value,
          badge: document.getElementById('prodBadge').value,
          description: document.getElementById('prodDesc').value,
        }),
      });
      e.target.reset();
      document.getElementById('prodSalePreview').value = '₹0';
      showToast('Piece published to ZAYRA catalog!');
      await Promise.all([loadAdminDashboard(), refreshStorefront()]);
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById('testNotifForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/notifications/test', {
        method: 'POST',
        body: JSON.stringify({
          channel: document.getElementById('notifChannel').value,
          recipientEmail: document.getElementById('notifEmail').value,
          recipientPhone: document.getElementById('notifPhone').value,
          title: document.getElementById('notifTitle').value,
          message: document.getElementById('notifMessage').value,
        }),
      });
      showToast('Email / Phone notification dispatched!');
      loadNotifications();
    } catch (err) {
      showToast(err.message);
    }
  });
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', async () => {
  initSlider();
  wireEvents();
  updateAuthUI();
  renderCart();
  await refreshStorefront();
});
