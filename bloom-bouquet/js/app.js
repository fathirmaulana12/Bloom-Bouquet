/* ==========================================
   BLOOM BOUQUET STUDIO - App interactivity (rewrite)
   Hash-routed single page app.
   ========================================== */
(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const ROUTES = ['splash', 'onboarding', 'login', 'register', 'home', 'detail', 'cart', 'checkout', 'success', 'track'];
  const TITLES = {
    splash: 'Bloom Bouquet Studio',
    onboarding: 'Kenalan dulu · Bloom Bouquet Studio',
    login: 'Masuk · Bloom Bouquet Studio',
    register: 'Daftar · Bloom Bouquet Studio',
    home: 'Beranda · Bloom Bouquet Studio',
    detail: 'Detail Buket · Bloom Bouquet Studio',
    cart: 'Keranjang · Bloom Bouquet Studio',
    checkout: 'Checkout · Bloom Bouquet Studio',
    success: 'Pesanan Diterima · Bloom Bouquet Studio',
    track: 'Lacak Pesanan · Bloom Bouquet Studio'
  };
  const FALLBACK_IMG = 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80';
  const PROMO_CODE = 'BLOOM20';
  const PROMOS = {
    BLOOM20: { code: 'BLOOM20', kind: 'percent', value: 0.2, max: 30000, label: 'Diskon 20%', note: 'Maks. Rp30.000' },
    HEMAT10: { code: 'HEMAT10', kind: 'percent', value: 0.1, max: 15000, label: 'Diskon 10%', note: 'Maks. Rp15.000' },
    FREEKIRIM: { code: 'FREEKIRIM', kind: 'shipping', value: 1, max: 10000, label: 'Gratis ongkir', note: 'Maks. Rp10.000' }
  };
  const BANK_ACCOUNTS = [
    { bank: 'BCA', number: '1234567890' },
    { bank: 'BRI', number: '002100012345678' },
    { bank: 'Mandiri', number: '1300001234567' }
  ];
  const DEMO_ACCOUNT = { name: 'Rina', email: 'rina@bloom.com', password: '12345678' };

  // ------- STATE -------
  const PRODUCTS = loadProducts();
  let activeCategory = 'Semua';
  let searchQuery = '';
  let selectedProductId = (PRODUCTS.find(p => p.id === 'p2') || PRODUCTS[0] || {}).id;
  let cart = loadCart().filter(item => PRODUCTS.some(p => p.id === item.id));
  let promoCode = (() => {
    const saved = loadPromoCode();
    return PROMOS[saved] ? saved : '';
  })();
  let deliveryMethod = 'Diantar';
  let deliveryFee = SHIPPING_FEE;
  let paymentMethod = 'QRIS';
  let addressBook = loadAddressBook();
  let favs = new Set(loadFavs().filter(id => PRODUCTS.some(p => p.id === id)));
  let currentRoute = 'splash';
  let user = loadUser();
  let editingProfile = false;
  let currentOrderId = '';
  let trackingId = '';

  // ------- HELPERS -------
  function getProduct(id) {
    return PRODUCTS.find(product => product.id === id);
  }
  function nameFromEmail(email) {
    const local = String(email || '').split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/[^a-zA-Z\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!local) return '';
    return local.replace(/\b[a-z]/g, char => char.toUpperCase());
  }
  function displayName() {
    return user.name || nameFromEmail(user.email) || 'Rina';
  }
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }
  function initialOf(name) {
    return (String(name || '').trim().charAt(0) || 'G').toUpperCase();
  }
  function syncAccountAvatar() {
    if (!user.email) return;
    const account = findAccount(user.email);
    if (account) upsertAccount({ ...account, avatar: user.avatar || '' });
  }
  function cartCount() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }
  function cartSubtotal() {
    return cart.reduce((sum, item) => {
      const product = getProduct(item.id);
      return sum + (product ? product.price * item.qty : 0);
    }, 0);
  }
  function activePromo() {
    return promoCode ? PROMOS[promoCode] || null : null;
  }
  function discountAmount() {
    const promo = activePromo();
    if (!promo) return 0;
    if (promo.kind === 'shipping') return Math.min(shippingForCart(), promo.max);
    return Math.min(Math.round(cartSubtotal() * promo.value), promo.max);
  }
  function shippingForCart() {
    return cart.length ? deliveryFee : 0;
  }
  function addressLine(address) {
    if (!address) return '';
    return [address.street, address.city, address.province, address.postal]
      .filter(Boolean)
      .join(', ');
  }
  function selectedAddress() {
    const list = addressBook.list || [];
    return list.find(address => address.id === addressBook.selectedId) || list[0] || null;
  }
  function addressRecipient(address) {
    if (!address) return displayName();
    if (address.custom) return address.name || displayName();
    return displayName() || address.name || '-';
  }
  function renderAddress() {
    const address = selectedAddress();
    const name = $('#addressUserName');
    const label = $('#addressLabel');
    const phone = $('#addressPhone');
    const text = $('#addressText');
    if (name) name.textContent = addressRecipient(address);
    if (label) label.textContent = (address && address.label) || 'Alamat';
    if (phone) phone.textContent = (address && address.phone) || '-';
    if (text) text.textContent = addressLine(address) || 'Belum ada alamat pengiriman.';
  }
  function formatTime(date = new Date()) {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  function parseRoute() {
    return (location.hash || '').replace(/^#\/?/, '').trim();
  }
  function persistCart() {
    saveCart(cart);
  }
  function persistFavs() {
    saveFavs(Array.from(favs));
  }
  function scrollScreenToTop(screen) {
    if (!screen) return;
    screen.scrollTop = 0;
    $$('.home-scroll, .checkout-scroll, .track-scroll', screen).forEach(scroller => {
      scroller.scrollTop = 0;
    });
  }

  // ------- FRAME SIZE (desktop) -------
  // The store now always fills the browser window; no frame-size toggle anymore.

  function navigate(route, options = {}) {
    const target = '#' + '/' + route;
    if (location.hash === target) {
      applyRoute(route);
      return;
    }
    if (options.replace) {
      try { history.replaceState(null, '', target); } catch (err) { /* ignore */ }
      applyRoute(route);
    } else {
      location.hash = target;
    }
  }

  // ------- TOAST -------
  let toastTimer;
  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  // ------- RENDER: USER -------
  function renderAvatar(name) {
    const hasAvatar = Boolean(user.avatar);

    const img = $('#avatarImg');
    if (img) {
      if (hasAvatar) {
        img.src = user.avatar;
        img.hidden = false;
        img.alt = `Foto profil ${name}`;
      } else {
        img.removeAttribute('src');
        img.hidden = true;
        img.alt = '';
      }
    }
    const fallback = $('#avatarFallback');
    if (fallback) fallback.hidden = hasAvatar;

    const preview = $('#avatarPreview');
    if (preview) {
      if (hasAvatar) {
        preview.src = user.avatar;
        preview.hidden = false;
        preview.alt = `Pratinjau foto profil ${name}`;
      } else {
        preview.removeAttribute('src');
        preview.hidden = true;
        preview.alt = '';
      }
    }
    const previewFallback = $('#avatarPreviewFallback');
    if (previewFallback) previewFallback.hidden = hasAvatar;

    const removeBtn = $('#btnRemoveAvatar');
    if (removeBtn) removeBtn.hidden = !hasAvatar;
  }

  function renderUser() {
    const name = displayName();

    const homeName = $('#homeUserName');
    if (homeName) homeName.textContent = name;

    const addressName = $('#addressUserName');
    if (addressName) addressName.textContent = name;

    const successSub = $('#successSub');
    if (successSub) successSub.textContent = `Terima kasih, ${name}! Pesananmu sedang kami proses.`;

    const loginName = $('#loginName');
    if (loginName && user.name) loginName.value = user.name;

    const loginEmail = $('#loginEmail');
    if (loginEmail && user.email) loginEmail.value = user.email;

    renderAvatar(name);
  }

  // ------- RENDER: HOME PRODUCTS -------
  function renderProducts() {
    const grid = $('#productGrid');
    if (!grid) return;

    const query = searchQuery.toLowerCase().trim();
    const list = PRODUCTS.filter(product => {
      const matchCategory = activeCategory === 'Semua'
        || product.category === activeCategory
        || (activeCategory === 'Populer' && (product.badge === 'Terlaris' || product.badge === 'Favorit'));
      const matchQuery = !query
        || product.name.toLowerCase().includes(query)
        || product.category.toLowerCase().includes(query);
      return matchCategory && matchQuery;
    });

    if (!list.length) {
      grid.innerHTML = '<div class="empty-products">Buket tidak ditemukan. Coba kata kunci atau kategori lain.</div>';
      return;
    }

    grid.innerHTML = list.map(product => {
      const liked = favs.has(product.id);
      return `
      <article class="product-card" data-open="${escapeHtml(product.id)}">
        <div class="product-media">
          <img src="${escapeHtml(product.image || FALLBACK_IMG)}" alt="${escapeHtml(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';">
          ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
          <button class="card-fav ${liked ? 'liked' : ''}" data-fav="${escapeHtml(product.id)}" aria-label="Favorit ${escapeHtml(product.name)}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><path d="M20.8 8.6a4.5 4.5 0 0 0-7.8-3L12 6.6l-1-1a4.5 4.5 0 0 0-7.8 3c0 1.3.5 2.5 1.4 3.4L12 19.4l7.4-7.4c.9-.9 1.4-2.1 1.4-3.4z"/></svg>
          </button>
        </div>
        <div class="product-body">
          <p class="product-cat">${escapeHtml(product.category)}</p>
          <h4 class="product-name">${escapeHtml(product.name)}</h4>
          <div class="product-rating">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="#F2B84B"><path d="M12 3.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 10.3l6.5-.9L12 3.5z"/></svg>
            <span>${product.rating} (${product.reviews})</span>
          </div>
          <div class="product-bottom">
            <span class="product-price">${formatRupiah(product.price)}</span>
            <button class="btn-add-mini" data-add="${escapeHtml(product.id)}" aria-label="Tambah ${escapeHtml(product.name)}">+</button>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  // ------- RENDER: DETAIL -------
  function syncFavIcon() {
    const liked = favs.has(selectedProductId);
    const icon = $('#favIcon');
    const button = $('#btnFav');
    if (!icon || !button) return;
    icon.setAttribute('fill', liked ? '#E07A7A' : 'none');
    icon.setAttribute('stroke', liked ? '#E07A7A' : 'currentColor');
    button.classList.toggle('liked', liked);
    button.style.background = liked ? '#FFF1F1' : '';
    button.setAttribute('aria-pressed', liked ? 'true' : 'false');
  }

  function renderDetail() {
    const product = getProduct(selectedProductId) || PRODUCTS[0];
    if (!product) return;
    selectedProductId = product.id;

    const img = $('#detailImg');
    if (img) {
      img.src = product.image || FALLBACK_IMG;
      img.alt = product.name;
      img.onerror = function () {
        this.onerror = null;
        this.src = FALLBACK_IMG;
      };
    }

    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };
    set('#detailCat', product.category);
    set('#detailName', product.name);
    set('#detailRating', product.rating);
    set('#detailReviews', `(${product.reviews} ulasan)`);
    set('#detailDesc', product.desc
      ? product.desc + ' Dirangkai cantik dengan wrapping premium dan pita elegan.'
      : 'Dirangkai cantik dengan wrapping premium dan pita elegan.');
    set('#detailPrice', formatRupiah(product.price));

    syncFavIcon();
  }

  // ------- RENDER: CART / CHECKOUT -------
  function updateBadges() {
    const count = cartCount();
    const badge = $('#navCartBadge');
    if (badge) {
      badge.textContent = count;
      badge.classList.toggle('show', count > 0);
    }
    $$('[data-cart-badge]').forEach(el => {
      el.textContent = count;
      el.classList.toggle('show', count > 0);
    });
  }

  function syncPromoInputs(force = false) {
    $$('#promoInput, #checkoutPromoInput').forEach(input => {
      if (!input) return;
      if (!force && document.activeElement === input) return;
      input.value = promoCode;
    });
  }

  function renderPromoUi() {
    const promo = activePromo();
    syncPromoInputs();
    const status = promo ? `${promo.code} aktif: ${promo.label} (${promo.note}).` : '';
    ['#promoStatus', '#checkoutPromoStatus'].forEach(selector => {
      const el = $(selector);
      if (!el) return;
      el.hidden = !promo;
      el.innerHTML = promo
        ? `<span>${escapeHtml(status)}</span><button type="button" class="promo-clear" data-clear-promo>Hapus</button>`
        : '';
    });
    ['#promoChips', '#checkoutPromoChips'].forEach(selector => {
      const wrap = $(selector);
      if (!wrap) return;
      wrap.innerHTML = Object.values(PROMOS).map(item => `
        <button type="button" class="promo-chip ${item.code === promoCode ? 'active' : ''}" data-promo-code="${escapeHtml(item.code)}">
          <strong>${escapeHtml(item.code)}</strong>
          <span>${escapeHtml(item.label)}</span>
        </button>`).join('');
    });
  }

  function applyPromo(rawCode) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      showToast('Masukkan kode promo dulu.');
      return;
    }

    const promo = PROMOS[code];
    if (!promo) {
      promoCode = '';
      savePromoCode('');
      syncPromoInputs(true);
      renderPromoUi();
      renderCart();
      renderCheckout();
      showToast('Kode promo tidak valid. Coba BLOOM20, HEMAT10, atau FREEKIRIM.');
      return;
    }

    promoCode = code;
    savePromoCode(code);
    syncPromoInputs();
    renderPromoUi();
    renderCart();
    renderCheckout();
    showToast(`Kode ${code} dipakai: ${promo.label}.`);
  }

  function clearPromo() {
    promoCode = '';
    savePromoCode('');
    syncPromoInputs();
    renderPromoUi();
    renderCart();
    renderCheckout();
    showToast('Kode promo dihapus.');
  }

  function renderCart() {
    const wrap = $('#cartItems');
    if (!wrap) return;

    if (!cart.length) {
      wrap.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 6h15l-1.5 9h-13z"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M6 6L5 3H2"/></svg>
          </div>
          <p>Keranjangmu masih kosong.</p>
          <p style="margin-top:6px;font-size:.7rem;color:#A89A92;">Yuk pilih buket favoritmu!</p>
          <button class="btn-main" data-empty-shop>Mulai belanja</button>
        </div>`;
    } else {
      wrap.innerHTML = cart.map(item => {
        const product = getProduct(item.id);
        if (!product) return '';
        return `
        <div class="cart-item">
          <img class="cart-item-img" src="${escapeHtml(product.image || FALLBACK_IMG)}" alt="${escapeHtml(product.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}';">
          <div class="cart-item-info">
            <p class="cart-item-name">${escapeHtml(product.name)}</p>
            <p class="cart-item-variant">Ukuran standar &middot; Pita cantik</p>
            <p class="cart-item-price">${formatRupiah(product.price)}</p>
          </div>
          <div class="qty-control">
            <button class="qty-btn" data-qty="${escapeHtml(product.id)}" data-delta="-1" aria-label="Kurangi ${escapeHtml(product.name)}">&minus;</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" data-qty="${escapeHtml(product.id)}" data-delta="1" aria-label="Tambah ${escapeHtml(product.name)}">+</button>
          </div>
        </div>`;
      }).join('');
    }

    const subtotal = cartSubtotal();
    const discount = discountAmount();
    const shipping = shippingForCart();
    const total = Math.max(0, subtotal + shipping - discount);

    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };
    set('#cartSubtotal', formatRupiah(subtotal));
    set('#cartShipping', formatRupiah(shipping));
    set('#cartDiscount', discount > 0 ? `- ${formatRupiah(discount)}` : '-Rp0');
    set('#cartTotal', formatRupiah(total));
    set('#cartCountPill', `${cartCount()} item`);

    const discountRow = $('#discountRow');
    if (discountRow) discountRow.style.display = discount > 0 ? 'flex' : 'none';

    renderPromoUi();
    updateBadges();
  }

  function renderPaymentPeek(total) {
    const el = $('#paymentPeek');
    if (!el) return;
    let badge = 'QR';
    let title = 'QRIS';
    let body = 'QR code dan NMID merchant muncul saat kamu menekan Bayar sekarang.';

    if (paymentMethod === 'Transfer bank') {
      badge = 'BK';
      title = 'Transfer bank';
      body = 'BCA 1234567890 · BRI 0021 0001 2345 678 · Mandiri 1300 0012 3456';
    } else if (paymentMethod === 'Bayar di tempat') {
      badge = 'Rp';
      title = 'Bayar di tempat';
      body = `Siapkan uang tunai ${formatRupiah(total)} saat pesanan tiba.`;
    }

    el.innerHTML = `
      <span class="payment-peek-badge">${escapeHtml(badge)}</span>
      <div class="payment-peek-body">
        <strong>${escapeHtml(title)}</strong>
        <span>${escapeHtml(body)}</span>
      </div>`;
  }

  function renderCheckout() {
    const subtotal = cartSubtotal();
    const discount = discountAmount();
    const shipping = cart.length ? deliveryFee : 0;
    const total = Math.max(0, subtotal + shipping - discount);

    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };
    set('#coSubtotal', formatRupiah(subtotal));
    set('#coShipping', shipping === 0 ? 'Gratis' : formatRupiah(shipping));
    set('#coDiscount', discount > 0 ? `- ${formatRupiah(discount)}` : '-Rp0');
    set('#coTotal', formatRupiah(total));

    const discountRow = $('#coDiscountRow');
    if (discountRow) discountRow.style.display = discount > 0 ? 'flex' : 'none';

    renderAddress();
    renderPromoUi();
    renderPaymentPeek(total);
  }

  // ------- ORDERS & TRACKING -------
  function orderSequence() {
    let seq = 24060;
    try {
      const saved = Number(localStorage.getItem(ORDER_KEY));
      if (saved >= 24060) seq = saved;
    } catch (err) { /* ignore */ }
    return seq;
  }

  function bumpOrderSequence() {
    const next = orderSequence() + 1;
    try { localStorage.setItem(ORDER_KEY, String(next)); } catch (err) { /* ignore */ }
    return next;
  }

  function latestOrder() {
    const orders = loadOrders();
    return orders[0] || null;
  }

  function formatOrderDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
      + ' · ' + date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  function orderSteps(order) {
    const isDelivery = order.delivery === 'Diantar';
    const isCod = order.payment === 'Bayar di tempat';
    return [
      {
        title: isCod ? 'Pesanan dikonfirmasi' : 'Pembayaran berhasil',
        desc: isCod ? 'Pesananmu sudah kami terima dan siap dirangkai.' : 'Pembayaranmu sudah kami terima.'
      },
      { title: 'Sedang dirangkai', desc: 'Buketmu sedang disiapkan dengan cinta.' },
      isDelivery
        ? { title: 'Diantar kurir', desc: 'Kurir akan mengantar ke alamat tujuan.' }
        : { title: 'Siap diambil', desc: 'Pesanan bisa diambil di studio kami.' },
      isDelivery
        ? { title: 'Sampai alamat', desc: 'Buket diterima dengan selamat.' }
        : { title: 'Pesanan selesai', desc: 'Terima kasih sudah memesan!' }
    ];
  }

  function orderStatusLabel(order) {
    if (order.stage >= 4) return order.delivery === 'Diantar' ? 'Sampai alamat' : 'Pesanan selesai';
    if (order.stage === 3) return order.delivery === 'Diantar' ? 'Menuju alamat' : 'Menunggu diambil';
    if (order.stage === 2) return order.delivery === 'Diantar' ? 'Diantar kurir' : 'Siap diambil';
    return 'Sedang dirangkai';
  }

  function orderStepTime(order, index) {
    if (index < order.stage) {
      return order.times[index] || (index === 0 ? 'Baru saja' : 'Selesai');
    }
    if (index === order.stage) {
      if (index === 1) return 'Sedang diproses';
      if (index === 2) return order.delivery === 'Diantar' ? 'Sedang diantar' : 'Siap diambil';
      if (index === 3) return order.delivery === 'Diantar' ? 'Sedang menuju alamat' : 'Menunggu diambil';
    }
    return '-';
  }

  function stepMarkup(step, state, time) {
    const check = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6L9 17l-5-5"/></svg>';
    const dot = state === 'done' ? check : state === 'active' ? '<span class="dot-pulse"></span>' : '';
    return `<li class="timeline-item ${state}">
      <div class="timeline-dot">${dot}</div>
      <div class="timeline-content">
        <p class="timeline-title">${escapeHtml(step.title)}</p>
        <p class="timeline-desc">${escapeHtml(step.desc)}</p>
        <p class="timeline-time">${escapeHtml(time)}</p>
      </div>
    </li>`;
  }

  function paintTimeline(container, order) {
    if (!container || !order) return;
    container.innerHTML = orderSteps(order).map((step, index) => {
      const state = index < order.stage ? 'done' : index === order.stage ? 'active' : '';
      return stepMarkup(step, state, orderStepTime(order, index));
    }).join('');
  }

  function orderAddressText(order) {
    if (!order.address) {
      return order.delivery === 'Ambil sendiri'
        ? 'Diambil sendiri di studio Bloom Bouquet, Bogor.'
        : 'Alamat pengiriman tidak tersedia.';
    }
    const address = order.address;
    return [address.street, address.city, address.province, address.postal]
      .filter(Boolean)
      .join(', ');
  }

  function createOrder() {
    const now = new Date();
    const id = 'BB-' + bumpOrderSequence();
    const items = cart.map(item => {
      const product = getProduct(item.id);
      return product ? {
        id: product.id,
        name: product.name,
        qty: item.qty,
        price: product.price,
        image: product.image
      } : null;
    }).filter(Boolean);
    const address = selectedAddress();
    const totals = checkoutTotals();
    const order = {
      id,
      createdAt: now.toISOString(),
      customer: displayName(),
      email: user.email || '',
      items,
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      discount: totals.discount,
      total: totals.total,
      promo: promoCode || '',
      delivery: deliveryMethod,
      payment: paymentMethod,
      address: address ? {
        label: address.label,
        name: addressRecipient(address),
        phone: address.phone,
        street: address.street,
        city: address.city,
        province: address.province,
        postal: address.postal
      } : null,
      stage: 1,
      times: [formatTime(now), '', '', ''],
      eta: new Date(now.getTime() + 45 * 60000)
        .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    currentOrderId = order.id;
    saveOrders([order, ...loadOrders().filter(entry => entry.id !== id)]);
    return order;
  }

  function renderSuccess(order) {
    const current = order || latestOrder();
    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };
    if (!current) {
      set('#successOrderId', '#BB-00000');
      return;
    }
    currentOrderId = current.id;
    set('#successOrderId', '#' + current.id);
    set('#trackingEta', current.delivery === 'Diantar'
      ? `Estimasi tiba ${current.eta || '-'}`
      : 'Siap diambil hari ini');
    paintTimeline($('#timeline'), current);
  }

  function renderTrackHistory(activeId) {
    const wrap = $('#trackOrderList');
    if (!wrap) return;
    const orders = loadOrders();
    if (!orders.length) {
      wrap.innerHTML = '<p class="track-history-empty">Belum ada pesanan. Yuk pesan buket pertamamu.</p>';
      return;
    }
    wrap.innerHTML = orders.slice(0, 6).map(order => {
      const count = order.items.reduce((sum, item) => sum + item.qty, 0);
      return `<button type="button" class="track-history-item ${order.id === activeId ? 'active' : ''}" data-track-order="${escapeHtml(order.id)}">
        <span class="track-history-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
        </span>
        <span class="track-history-body">
          <strong>#${escapeHtml(order.id)}</strong>
          <span>${count} item · ${formatRupiah(order.total)}</span>
        </span>
        <span class="track-history-side">
          <em>${escapeHtml(orderStatusLabel(order))}</em>
          <span>${escapeHtml(formatOrderDate(order.createdAt).split(' · ')[0])}</span>
        </span>
      </button>`;
    }).join('');
  }

  function renderTrack(orderId) {
    const orders = loadOrders();
    const wanted = String(orderId || '').replace(/^#/, '').trim();
    const order = orders.find(entry => entry.id === wanted) || orders[0] || null;
    const body = $('#trackBody');
    const empty = $('#trackEmpty');

    if (!order) {
      trackingId = '';
      if (body) body.hidden = true;
      if (empty) empty.hidden = false;
      renderTrackHistory('');
      return;
    }

    trackingId = order.id;
    if (body) body.hidden = false;
    if (empty) empty.hidden = true;

    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };
    set('#trackOrderId', '#' + order.id);
    set('#trackStatusPill', orderStatusLabel(order));
    set('#trackDate', formatOrderDate(order.createdAt));
    set('#trackEta', order.delivery === 'Diantar'
      ? `Estimasi tiba ${order.eta || '-'}`
      : 'Siap diambil hari ini');
    set('#trackPayment', order.payment);
    set('#trackTotal', formatRupiah(order.total));
    set('#trackCustomer', order.customer || '-');
    set('#trackAddressLabel', order.delivery === 'Ambil sendiri'
      ? 'Ambil sendiri'
      : order.address ? order.address.label : 'Alamat');
    set('#trackAddressText', order.delivery === 'Ambil sendiri'
      ? 'Bloom Bouquet Studio, Jl. Melati No. 12, Bogor Tengah. Tunjukkan nomor pesanan saat mengambil.'
      : orderAddressText(order));
    set('#trackItems', order.items.length
      ? `${order.items.reduce((sum, item) => sum + item.qty, 0)} item · ${order.items.map(item => item.name).join(', ')}`
      : 'Item tidak tersedia');

    const pill = $('#trackStatusPill');
    if (pill) pill.dataset.stage = String(order.stage);

    paintTimeline($('#trackTimeline'), order);

    const advance = $('#btnAdvanceStatus');
    if (advance) {
      const done = order.stage >= 4;
      advance.textContent = done ? 'Pesanan selesai' : 'Perbarui status';
      advance.classList.toggle('is-done', done);
      advance.disabled = done;
    }

    renderTrackHistory(order.id);
  }

  function advanceOrderStatus(id) {
    const orders = loadOrders();
    const index = orders.findIndex(order => order.id === id);
    if (index === -1) {
      showToast('Pesanan tidak ditemukan.');
      return;
    }
    const order = orders[index];
    if (order.stage >= 4) {
      showToast(order.delivery === 'Diantar' ? 'Pesanan sudah sampai. Terima kasih!' : 'Pesanan sudah selesai. Terima kasih!');
      return;
    }

    order.stage = Math.min(4, order.stage + 1);
    order.times[order.stage - 1] = formatTime();
    orders[index] = order;
    saveOrders(orders);
    renderTrack(order.id);

    if (order.stage >= 4) {
      showToast(order.delivery === 'Diantar'
        ? 'Pesanan sudah sampai! Terima kasih.'
        : 'Pesanan sudah selesai! Terima kasih.');
    } else {
      showToast(`Status pesanan diperbarui: ${orderStatusLabel(order)}.`);
    }
  }

  function reorder(order) {
    const available = order.items.filter(item => getProduct(item.id));
    if (!available.length) {
      showToast('Produk pada pesanan ini sudah tidak tersedia.');
      return;
    }
    available.forEach(item => {
      const existing = cart.find(entry => entry.id === item.id);
      if (existing) existing.qty += item.qty;
      else cart.push({ id: item.id, qty: item.qty });
    });
    persistCart();
    renderCart();
    renderCheckout();
    showToast('Item pesanan ditambahkan lagi ke keranjang.');
    navigate('cart');
  }

  // ------- ACTIONS -------
  function addToCart(id, qty = 1) {
    const product = getProduct(id);
    if (!product) return;
    const existing = cart.find(item => item.id === id);
    if (existing) existing.qty += qty;
    else cart.push({ id, qty });
    persistCart();
    renderCart();
    renderCheckout();
    showToast(`${product.name} ditambahkan ke keranjang.`);
  }

  function setQty(id, delta) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(entry => entry.id !== id);
    persistCart();
    renderCart();
    renderCheckout();
  }

  function handleAvatarFile(file) {
    const input = $('#avatarInput');
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      showToast('Pilih file gambar (JPG, PNG, atau WEBP).');
      if (input) input.value = '';
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      showToast('Ukuran foto maksimal 6 MB.');
      if (input) input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        try {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas tidak tersedia');
          const width = image.naturalWidth || image.width;
          const height = image.naturalHeight || image.height;
          const side = Math.min(width, height);
          ctx.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
          user.avatar = canvas.toDataURL('image/jpeg', 0.86);
          saveUser(user);
          syncAccountAvatar();
          renderUser();
          showToast('Foto profil diperbarui.');
        } catch (err) {
          showToast('Foto gagal diproses. Coba gambar lain.');
        }
        if (input) input.value = '';
      };
      image.onerror = () => {
        showToast('Foto tidak bisa dibaca. Coba gambar lain.');
        if (input) input.value = '';
      };
      image.src = String(reader.result || '');
    };
    reader.onerror = () => {
      showToast('Foto gagal dibaca. Coba lagi.');
      if (input) input.value = '';
    };
    reader.readAsDataURL(file);
  }

  function openProduct(id) {
    if (!getProduct(id)) return;
    selectedProductId = id;
    renderDetail();
    navigate('detail');
  }

  function openProfile() {
    renderUser();
    editingProfile = true;
    const loginName = $('#loginName');
    if (loginName) loginName.value = user.name || nameFromEmail(user.email) || '';
    navigate('login');
    setTimeout(() => {
      const field = $('#loginName');
      if (field) { field.focus(); field.select(); }
    }, 320);
    showToast('Ubah nama dan foto profilmu di sini.');
  }

  function goCatalog() {
    navigate('home');
    setTimeout(() => {
      const section = $('#catalogSection');
      const scroller = $('.home-scroll');
      if (section && scroller) {
        scroller.scrollTo({ top: Math.max(0, section.offsetTop - 16), behavior: 'smooth' });
      }
      const search = $('#homeSearch');
      if (search) search.focus({ preventScroll: true });
    }, 280);
  }

  // ------- AUTH -------
  function goRegister() {
    editingProfile = false;
    navigate('register');
    setTimeout(() => {
      const field = $('#regName');
      if (field) field.focus();
    }, 280);
  }

  function signInAccount(account, message) {
    const name = account.name || nameFromEmail(account.email) || 'Rina';
    user = { name, email: account.email, avatar: account.avatar || '' };
    editingProfile = false;
    saveUser(user);
    renderUser();
    closeGoogleModal();
    showToast(message || `Berhasil masuk. Selamat datang, ${name}!`);
    navigate('home');
  }

  async function handleEmailLogin() {
    const email = String((($('#loginEmail') || {}).value) || '').trim();
    const password = String((($('#loginPass') || {}).value) || '');
    const typedName = String((($('#loginName') || {}).value) || '').trim();

    if (!email || !password) {
      showToast('Isi email dan kata sandi dulu ya.');
      return;
    }
    if (!isValidEmail(email)) {
      showToast('Format email belum benar.');
      return;
    }

    // Halaman profil memakai form yang sama: simpan perubahan nama tanpa login ulang.
    if (editingProfile && user.email && user.name && email.toLowerCase() === user.email.toLowerCase()) {
      const account = findAccount(email);
      const name = typedName || (account && account.name) || user.name || nameFromEmail(email);
      user = { ...user, name, email };
      editingProfile = false;
      saveUser(user);
      if (account) upsertAccount({ ...account, name, avatar: user.avatar || account.avatar });
      renderUser();
      showToast('Profil berhasil diperbarui.');
      navigate('home');
      return;
    }

    let account = findAccount(email);

    // Akun demo tetap bisa dipakai untuk mencoba alur tanpa mendaftar.
    if (!account && email.toLowerCase() === DEMO_ACCOUNT.email && password === DEMO_ACCOUNT.password) {
      account = upsertAccount({
        name: DEMO_ACCOUNT.name,
        email: DEMO_ACCOUNT.email,
        passHash: await hashPassword(DEMO_ACCOUNT.password),
        provider: 'email'
      });
    }

    if (!account) {
      showToast('Akun belum terdaftar. Klik Daftar untuk membuat akun baru.');
      return;
    }
    if (account.provider === 'google' && !account.passHash) {
      showToast('Akun ini terdaftar lewat Google. Klik Lanjut dengan Google.');
      return;
    }

    const hash = await hashPassword(password);
    if (account.passHash && account.passHash !== hash) {
      showToast('Kata sandi salah. Coba lagi ya.');
      return;
    }

    const name = typedName || account.name || nameFromEmail(email) || 'Rina';
    account = upsertAccount({ ...account, name, passHash: account.passHash || hash });
    signInAccount(account, `Berhasil masuk. Selamat datang, ${name}!`);
  }

  async function handleRegister() {
    const name = String((($('#regName') || {}).value) || '').trim();
    const email = String((($('#regEmail') || {}).value) || '').trim();
    const password = String((($('#regPass') || {}).value) || '');
    const confirm = String((($('#regPass2') || {}).value) || '');
    const agree = Boolean(($('#regAgree') || {}).checked);

    if (name.length < 2) {
      showToast('Isi nama lengkap dulu ya.');
      return;
    }
    if (!isValidEmail(email)) {
      showToast('Masukkan email yang valid, contoh nama@email.com.');
      return;
    }
    if (password.length < 6) {
      showToast('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirm) {
      showToast('Konfirmasi kata sandi belum sama.');
      return;
    }
    if (!agree) {
      showToast('Centang persetujuan syarat & ketentuan dulu ya.');
      return;
    }
    if (findAccount(email)) {
      showToast('Email ini sudah terdaftar. Silakan masuk.');
      return;
    }

    const account = upsertAccount({
      name,
      email,
      passHash: await hashPassword(password),
      provider: 'email',
      avatar: ''
    });

    const form = $('#registerForm');
    if (form) form.reset();
    signInAccount(account, `Akun berhasil dibuat. Selamat datang, ${name}!`);
  }

  function renderGoogleAccounts() {
    const wrap = $('#googleAccountList');
    if (!wrap) return;
    const accounts = loadAccounts().filter(account => account.provider === 'google');

    if (!accounts.length) {
      wrap.innerHTML = '';
      wrap.hidden = true;
      return;
    }

    const arrow = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>';
    wrap.hidden = false;
    wrap.innerHTML = accounts.map(account => {
      const name = account.name || nameFromEmail(account.email) || 'Pengguna Google';
      return `
        <button type="button" class="google-account" data-google-account="${escapeHtml(account.email)}">
          <span class="google-account-avatar">${escapeHtml(initialOf(name))}</span>
          <span class="google-account-text">
            <strong>${escapeHtml(name)}</strong>
            <small>${escapeHtml(account.email)}</small>
          </span>
          ${arrow}
        </button>`;
    }).join('');
  }

  function openGoogleModal() {
    const modal = $('#googleModal');
    if (!modal) return;

    const fromRegister = currentRoute === 'register';
    const sourceEmail = String(fromRegister
      ? ((($('#regEmail') || {}).value) || '')
      : ((($('#loginEmail') || {}).value) || '')).trim();
    const sourceName = String(fromRegister
      ? ((($('#regName') || {}).value) || '')
      : ((($('#loginName') || {}).value) || '')).trim();
    const emailField = $('#googleEmail');
    const nameField = $('#googleName');
    if (emailField) emailField.value = sourceEmail;
    if (nameField) nameField.value = sourceName;

    renderGoogleAccounts();
    modal.hidden = false;
    setTimeout(() => {
      const target = emailField && !emailField.value ? emailField : nameField;
      if (target) target.focus();
    }, 60);
  }

  function closeGoogleModal() {
    const modal = $('#googleModal');
    if (modal) modal.hidden = true;
  }

  function handleGoogleContinue(emailOverride) {
    const email = String(emailOverride || (($('#googleEmail') || {}).value) || '').trim();
    const typedName = String((($('#googleName') || {}).value) || '').trim();

    if (!isValidEmail(email)) {
      showToast('Masukkan email Google yang valid.');
      return;
    }

    const existing = findAccount(email);
    const name = typedName || (existing && existing.name) || nameFromEmail(email) || 'Pengguna Google';
    const account = upsertAccount({
      ...(existing || {}),
      name,
      email,
      provider: 'google',
      passHash: existing ? existing.passHash : ''
    });

    signInAccount(account, `Berhasil masuk dengan Google. Selamat datang, ${name}!`);
  }

  // ------- ADDRESS BOOK -------
  function renderAddressList() {
    const wrap = $('#addressList');
    if (!wrap) return;

    wrap.innerHTML = addressBook.list.map(address => {
      const active = address.id === addressBook.selectedId;
      const canDelete = addressBook.list.length > 1;
      return `
        <article class="address-option ${active ? 'selected' : ''}" data-address-select="${escapeHtml(address.id)}">
          <span class="address-option-radio" aria-hidden="true">
            ${active ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>' : ''}
          </span>
          <div class="address-option-body">
            <p class="address-option-head">
              <strong>${escapeHtml(address.label || 'Alamat')}</strong>
              ${active ? '<span class="address-badge">Dipakai</span>' : ''}
            </p>
            <p class="address-option-name">${escapeHtml(addressRecipient(address))} &middot; ${escapeHtml(address.phone || '-')}</p>
            <p class="address-option-text">${escapeHtml(addressLine(address))}</p>
          </div>
          <div class="address-option-actions">
            <button type="button" class="address-action" data-address-edit="${escapeHtml(address.id)}" aria-label="Ubah alamat ${escapeHtml(address.label || '')}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
            </button>
            ${canDelete ? `
            <button type="button" class="address-action danger" data-address-delete="${escapeHtml(address.id)}" aria-label="Hapus alamat ${escapeHtml(address.label || '')}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>
            </button>` : ''}
          </div>
        </article>`;
    }).join('');
  }

  function openAddressModal() {
    renderAddressList();
    const list = $('#addressList');
    const addBtn = $('#btnAddAddress');
    const form = $('#addressForm');
    if (list) list.hidden = false;
    if (addBtn) addBtn.hidden = false;
    if (form) form.hidden = true;

    const modal = $('#addressModal');
    if (modal) modal.hidden = false;
  }

  function closeAddressModal() {
    const modal = $('#addressModal');
    if (modal) modal.hidden = true;
  }

  function openAddressForm(id) {
    const address = addressBook.list.find(item => item.id === id) || null;
    $('#addrId').value = address ? address.id : '';
    $('#addrLabel').value = address ? address.label : '';
    $('#addrName').value = address ? address.name : displayName();
    $('#addrPhone').value = address ? address.phone : '';
    $('#addrStreet').value = address ? address.street : '';
    $('#addrCity').value = address ? address.city : 'Kota Bogor';
    $('#addrPostal').value = address ? address.postal : '';

    const list = $('#addressList');
    const addBtn = $('#btnAddAddress');
    const form = $('#addressForm');
    if (list) list.hidden = true;
    if (addBtn) addBtn.hidden = true;
    if (form) form.hidden = false;
    setTimeout(() => { const field = $('#addrName'); if (field) field.focus(); }, 80);
  }

  function hideAddressForm() {
    const list = $('#addressList');
    const addBtn = $('#btnAddAddress');
    const form = $('#addressForm');
    if (list) list.hidden = false;
    if (addBtn) addBtn.hidden = false;
    if (form) form.hidden = true;
  }

  function selectAddress(id) {
    const address = addressBook.list.find(item => item.id === id);
    if (!address) return;
    addressBook.selectedId = address.id;
    saveAddressBook(addressBook);
    renderAddressList();
    renderCheckout();
    closeAddressModal();
    showToast(`Alamat pengiriman diganti ke ${address.label || 'alamat'} ${address.name || ''}.`);
  }

  function saveAddressForm() {
    const id = ($('#addrId') || {}).value || '';
    const label = String((($('#addrLabel') || {}).value) || '').trim() || 'Alamat';
    const name = String((($('#addrName') || {}).value) || '').trim();
    const phone = String((($('#addrPhone') || {}).value) || '').trim();
    const street = String((($('#addrStreet') || {}).value) || '').trim();
    const city = String((($('#addrCity') || {}).value) || '').trim();
    const postal = String((($('#addrPostal') || {}).value) || '').trim();

    if (name.length < 2) {
      showToast('Isi nama penerima dulu ya.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      showToast('Nomor HP belum lengkap.');
      return;
    }
    if (street.length < 6) {
      showToast('Alamat lengkap minimal 6 karakter.');
      return;
    }
    if (!city) {
      showToast('Isi kota pengiriman.');
      return;
    }
    if (!/^\d{4,6}$/.test(postal)) {
      showToast('Kode pos harus 4–6 angka.');
      return;
    }

    const existing = addressBook.list.find(item => item.id === id);
    const next = {
      id: existing ? existing.id : 'addr-' + Date.now().toString(36),
      label,
      name,
      phone,
      street,
      city,
      province: existing ? existing.province : 'Jawa Barat',
      postal,
      custom: true
    };

    if (existing) {
      addressBook.list = addressBook.list.map(item => (item.id === existing.id ? next : item));
    } else {
      addressBook.list = [...addressBook.list, next];
    }
    addressBook.selectedId = next.id;
    saveAddressBook(addressBook);
    hideAddressForm();
    renderAddressList();
    renderCheckout();
    closeAddressModal();
    showToast(existing ? 'Alamat pengiriman diperbarui.' : 'Alamat baru ditambahkan.');
  }

  function deleteAddress(id) {
    if (addressBook.list.length <= 1) {
      showToast('Minimal satu alamat harus tersimpan.');
      return;
    }
    addressBook.list = addressBook.list.filter(item => item.id !== id);
    if (!addressBook.list.some(item => item.id === addressBook.selectedId)) {
      addressBook.selectedId = addressBook.list[0].id;
    }
    saveAddressBook(addressBook);
    renderAddressList();
    renderCheckout();
    showToast('Alamat dihapus.');
  }

  // ------- PAYMENT -------
  function checkoutTotals() {
    const subtotal = cartSubtotal();
    const discount = discountAmount();
    const shipping = cart.length ? deliveryFee : 0;
    return {
      subtotal,
      discount,
      shipping,
      total: Math.max(0, subtotal + shipping - discount)
    };
  }

  function drawQrisCode(canvas, seed) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const modules = 29;
    const margin = 2;
    const cell = size / (modules + margin * 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#2E2522';

    let state = Math.max(1, Math.floor(seed || 1) % 2147483647);
    const rand = () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
    const finderRange = (row, col) => (
      (row < 9 && col < 9)
      || (row < 9 && col >= modules - 8)
      || (row >= modules - 8 && col < 9)
    );
    const drawFinder = (col, row) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const edge = r === 0 || r === 6 || c === 0 || c === 6;
          const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          if (edge || core) {
            ctx.fillRect((col + c + margin) * cell, (row + r + margin) * cell, cell, cell);
          }
        }
      }
    };

    for (let row = 0; row < modules; row += 1) {
      for (let col = 0; col < modules; col += 1) {
        if (finderRange(row, col)) continue;
        if (rand() > 0.56) ctx.fillRect((col + margin) * cell, (row + margin) * cell, cell, cell);
      }
    }
    drawFinder(0, 0);
    drawFinder(modules - 7, 0);
    drawFinder(0, modules - 7);
  }

  function renderPaymentContent() {
    const content = $('#paymentContent');
    const desc = $('#paymentDesc');
    const confirm = $('#btnConfirmPayment');
    if (!content) return;

    const totals = checkoutTotals();
    const totalText = formatRupiah(totals.total);
    const totalBlock = `
      <div class="pay-total">
        <span>Total pembayaran</span>
        <strong>${escapeHtml(totalText)}</strong>
      </div>`;

    if (paymentMethod === 'Transfer bank') {
      if (desc) desc.textContent = 'Transfer ke salah satu rekening Bloom Bouquet Studio berikut.';
      content.innerHTML = `${totalBlock}
        <div class="bank-list">
          ${BANK_ACCOUNTS.map(account => `
            <div class="bank-row">
              <span class="bank-badge">${escapeHtml(account.bank)}</span>
              <div class="bank-info">
                <strong>${escapeHtml(account.number)}</strong>
                <span>a.n. Bloom Bouquet Studio</span>
              </div>
              <button type="button" class="bank-copy" data-copy="${escapeHtml(account.number)}">Salin</button>
            </div>`).join('')}
        </div>
        <p class="pay-note">Setelah transfer, tekan tombol di bawah. Pesanan akan diproses otomatis.</p>`;
      if (confirm) confirm.textContent = 'Saya sudah transfer';
      return;
    }

    if (paymentMethod === 'Bayar di tempat') {
      if (desc) desc.textContent = 'Bayar tunai saat buket diterima.';
      content.innerHTML = `${totalBlock}
        <div class="cod-note">
          <span class="cod-icon">Rp</span>
          <p>Siapkan uang tunai <strong>${escapeHtml(totalText)}</strong> saat kurir tiba. Kurir tidak membawa uang kembalian.</p>
        </div>`;
      if (confirm) confirm.textContent = 'Konfirmasi pesanan';
      return;
    }

    if (desc) desc.textContent = 'Scan QRIS berikut dengan aplikasi e-wallet atau m-banking.';
    content.innerHTML = `${totalBlock}
      <div class="qris-box">
        <div class="qris-frame">
          <canvas id="qrisCanvas" width="180" height="180" aria-label="Kode QRIS demo"></canvas>
          <span class="qris-tag">QRIS</span>
        </div>
        <p class="qris-merchant">Bloom Bouquet Studio</p>
        <p class="qris-nmid">NMID: ID1024 8891 0023</p>
      </div>
      <p class="pay-note">Kode QRIS ini berupa simulasi untuk tampilan. Tidak ada transaksi nyata yang diproses.</p>`;
    if (confirm) confirm.textContent = 'Saya sudah bayar';
    drawQrisCode($('#qrisCanvas'), totals.total || 1);
  }

  function openPaymentModal() {
    renderPaymentContent();
    const modal = $('#paymentModal');
    if (modal) modal.hidden = false;
  }

  function closePaymentModal() {
    const modal = $('#paymentModal');
    if (modal) modal.hidden = true;
  }

  function copyText(text) {
    const value = String(text || '');
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value);
    }
    return new Promise((resolve, reject) => {
      try {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        if (ok) resolve();
        else reject(new Error('copy failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function completePayment() {
    if (!cart.length) {
      closePaymentModal();
      showToast('Keranjang kosong. Pilih buket dulu.');
      navigate('home');
      return;
    }

    const method = paymentMethod;
    const order = createOrder();
    renderSuccess(order);
    closePaymentModal();
    showToast(method === 'Bayar di tempat'
      ? 'Pesanan COD dikonfirmasi. Bayar tunai saat buket diterima.'
      : `Pembayaran ${method} berhasil! Pesanan diterima.`);
    navigate('success');

    cart = [];
    promoCode = '';
    savePromoCode('');
    persistCart();
    syncPromoInputs();
    renderPromoUi();
    renderCart();
    renderCheckout();
  }

  // ------- ROUTER -------
  function applyRoute(routeName) {
    const [rawRoute, ...paramParts] = String(routeName || '').split('/');
    const routeParam = decodeURIComponent(paramParts.join('/'));
    let route = rawRoute;
    if (!ROUTES.includes(route)) {
      route = 'home';
      try { history.replaceState(null, '', '#/home'); } catch (err) { /* ignore */ }
    }

    if (route === 'checkout' && !cart.length) {
      showToast('Keranjang masih kosong. Pilih buket dulu ya.');
      navigate('cart', { replace: true });
      return;
    }

    currentRoute = route;
    $$('.app-screen').forEach(screen => {
      const active = screen.dataset.route === route;
      screen.classList.toggle('active', active);
      screen.setAttribute('aria-hidden', active ? 'false' : 'true');
      if (active) scrollScreenToTop(screen);
    });

    $$('.app-nav a[data-nav-route]').forEach(link => {
      const navRoute = link.dataset.navRoute;
      link.classList.toggle('active', navRoute === route || (route === 'detail' && navRoute === 'home'));
    });

    if (route === 'home') {
      $$('.bnav-item').forEach(item => item.classList.toggle('active', item.dataset.nav === 'home'));
    }
    if (route === 'cart') renderCart();
    if (route === 'checkout') renderCheckout();
    if (route === 'detail') renderDetail();
    if (route === 'success') renderSuccess();
    if (route === 'track') renderTrack(routeParam);
    if (route === 'login') {
      const title = $('#loginTitle');
      const sub = $('#loginSub');
      const submit = $('#btnLogin');
      if (title) title.textContent = editingProfile ? 'Profil' : 'Masuk';
      if (sub) sub.textContent = editingProfile ? 'Perbarui nama dan foto profilmu' : 'Selamat datang kembali';
      if (submit) submit.textContent = editingProfile ? 'Simpan perubahan' : 'Masuk';
    }

    document.title = TITLES[route] || TITLES.home;
    if (!['splash', 'onboarding', 'login', 'register'].includes(route)) {
      try { sessionStorage.setItem('bb_entered', '1'); } catch (err) { /* ignore */ }
    }
  }

  // ------- EVENT BINDING -------
  function bind() {
    window.addEventListener('hashchange', () => applyRoute(parseRoute()));

    // Splash & onboarding
    const start = $('#btnStart');
    if (start) start.addEventListener('click', () => navigate('onboarding'));
    const skip = $('#btnSkip');
    if (skip) skip.addEventListener('click', () => { editingProfile = false; navigate('login'); });
    const next = $('#btnNext');
    if (next) next.addEventListener('click', () => { editingProfile = false; navigate('login'); });

    // Login
    const loginBtn = $('#btnLogin');
    if (loginBtn) {
      loginBtn.addEventListener('click', () => {
        handleEmailLogin().catch(() => showToast('Terjadi kendala saat masuk. Coba lagi.'));
      });
    }
    const loginForm = $('#loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', event => {
        event.preventDefault();
        if (loginBtn) loginBtn.click();
      });
    }
    const google = $('#btnGoogle');
    if (google) {
      google.addEventListener('click', openGoogleModal);
    }
    const forgot = $('#btnForgot');
    if (forgot) forgot.addEventListener('click', () => showToast('Link reset kata sandi (simulasi) dikirim ke email.'));
    const register = $('#btnRegister');
    if (register) register.addEventListener('click', goRegister);

    // Daftar akun baru
    const registerBtn = $('#btnRegisterSubmit');
    if (registerBtn) {
      registerBtn.addEventListener('click', () => {
        handleRegister().catch(() => showToast('Terjadi kendala saat mendaftar. Coba lagi.'));
      });
    }
    const registerForm = $('#registerForm');
    if (registerForm) {
      registerForm.addEventListener('submit', event => {
        event.preventDefault();
        if (registerBtn) registerBtn.click();
      });
    }
    const goLogin = $('#btnGoLogin');
    if (goLogin) goLogin.addEventListener('click', () => { editingProfile = false; navigate('login'); });
    const googleRegister = $('#btnGoogleRegister');
    if (googleRegister) googleRegister.addEventListener('click', openGoogleModal);

    // Login dengan Google (simulasi akun Google di browser)
    const googleClose = $('#btnGoogleClose');
    if (googleClose) googleClose.addEventListener('click', closeGoogleModal);
    const googleForm = $('#googleForm');
    if (googleForm) {
      googleForm.addEventListener('submit', event => {
        event.preventDefault();
        handleGoogleContinue();
      });
    }
    const googleContinue = $('#btnGoogleContinue');
    if (googleContinue) {
      googleContinue.addEventListener('click', () => {
        if (googleForm) googleForm.requestSubmit();
        else handleGoogleContinue();
      });
    }
    const googleAccountList = $('#googleAccountList');
    if (googleAccountList) {
      googleAccountList.addEventListener('click', event => {
        const button = event.target.closest('[data-google-account]');
        if (!button) return;
        handleGoogleContinue(button.dataset.googleAccount);
      });
    }
    const googleModal = $('#googleModal');
    if (googleModal) {
      googleModal.addEventListener('click', event => {
        if (event.target === googleModal) closeGoogleModal();
      });
    }
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && googleModal && !googleModal.hidden) closeGoogleModal();
    });

    // Foto profil
    const pickAvatar = $('#btnPickAvatar');
    const avatarInput = $('#avatarInput');
    if (pickAvatar && avatarInput) {
      pickAvatar.addEventListener('click', () => avatarInput.click());
    }
    if (avatarInput) {
      avatarInput.addEventListener('change', () => {
        handleAvatarFile(avatarInput.files && avatarInput.files[0]);
      });
    }
    const removeAvatar = $('#btnRemoveAvatar');
    if (removeAvatar) {
      removeAvatar.addEventListener('click', () => {
        user.avatar = '';
        saveUser(user);
        syncAccountAvatar();
        renderUser();
        showToast('Foto profil dihapus.');
      });
    }

    // Home
    const search = $('#homeSearch');
    if (search) {
      search.addEventListener('input', event => {
        searchQuery = event.target.value;
        renderProducts();
      });
    }
    const chips = $('#categoryChips');
    if (chips) {
      chips.addEventListener('click', event => {
        const chip = event.target.closest('.chip');
        if (!chip) return;
        $$('#categoryChips .chip').forEach(item => item.classList.remove('active'));
        chip.classList.add('active');
        activeCategory = chip.dataset.cat;
        renderProducts();
      });
    }
    const promoBtn = $('#btnPromo');
    if (promoBtn) {
      promoBtn.addEventListener('click', () => {
        activeCategory = 'Populer';
        $$('#categoryChips .chip').forEach(chip => chip.classList.toggle('active', chip.dataset.cat === 'Populer'));
        renderProducts();
        applyPromo(PROMO_CODE);
      });
    }
    const seeAll = $('#btnSeeAll');
    if (seeAll) {
      seeAll.addEventListener('click', () => {
        activeCategory = 'Semua';
        $$('#categoryChips .chip').forEach(chip => chip.classList.toggle('active', chip.dataset.cat === 'Semua'));
        searchQuery = '';
        if (search) search.value = '';
        renderProducts();
        showToast('Menampilkan semua buket.');
      });
    }
    const avatar = $('#btnAvatar');
    if (avatar) avatar.addEventListener('click', openProfile);

    const grid = $('#productGrid');
    if (grid) {
      grid.addEventListener('click', event => {
        const favButton = event.target.closest('[data-fav]');
        if (favButton) {
          event.stopPropagation();
          const id = favButton.dataset.fav;
          if (favs.has(id)) {
            favs.delete(id);
            showToast('Dihapus dari favorit.');
          } else {
            favs.add(id);
            showToast('Ditambahkan ke favorit.');
          }
          persistFavs();
          renderProducts();
          syncFavIcon();
          return;
        }
        const addButton = event.target.closest('[data-add]');
        if (addButton) {
          event.stopPropagation();
          addToCart(addButton.dataset.add, 1);
          return;
        }
        const card = event.target.closest('[data-open]');
        if (card) openProduct(card.dataset.open);
      });
    }

    // Bottom navigation
    $$('.bnav-item').forEach(button => {
      button.addEventListener('click', () => {
        const nav = button.dataset.nav;
        if (nav === 'home') navigate('home');
        else if (nav === 'catalog') goCatalog();
        else if (nav === 'cart') navigate('cart');
        else if (nav === 'profile') openProfile();
      });
    });

    // Detail
    const detailBack = $('#btnDetailBack');
    if (detailBack) detailBack.addEventListener('click', () => navigate('home'));
    const favBtn = $('#btnFav');
    if (favBtn) {
      favBtn.addEventListener('click', () => {
        if (favs.has(selectedProductId)) {
          favs.delete(selectedProductId);
          showToast('Dihapus dari favorit.');
        } else {
          favs.add(selectedProductId);
          showToast('Ditambahkan ke favorit.');
        }
        persistFavs();
        syncFavIcon();
        renderProducts();
      });
    }
    const addDetail = $('#btnAddToCart');
    if (addDetail) {
      addDetail.addEventListener('click', () => {
        addToCart(selectedProductId, 1);
        navigate('cart');
      });
    }

    // Cart
    const cartBack = $('#btnCartBack');
    if (cartBack) cartBack.addEventListener('click', () => navigate('home'));
    const cartItems = $('#cartItems');
    if (cartItems) {
      cartItems.addEventListener('click', event => {
        if (event.target.closest('[data-empty-shop]')) {
          navigate('home');
          return;
        }
        const button = event.target.closest('[data-qty]');
        if (!button) return;
        setQty(button.dataset.qty, Number(button.dataset.delta));
      });
    }
    const applyCartPromo = $('#btnApplyPromo');
    if (applyCartPromo) {
      applyCartPromo.addEventListener('click', () => applyPromo(($('#promoInput') || {}).value));
    }
    const applyCheckoutPromo = $('#btnCheckoutPromo');
    if (applyCheckoutPromo) {
      applyCheckoutPromo.addEventListener('click', () => applyPromo(($('#checkoutPromoInput') || {}).value));
    }
    ['#promoInput', '#checkoutPromoInput'].forEach(selector => {
      const input = $(selector);
      if (!input) return;
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          applyPromo(input.value);
        }
      });
    });
    ['#promoChips', '#checkoutPromoChips'].forEach(selector => {
      const wrap = $(selector);
      if (!wrap) return;
      wrap.addEventListener('click', event => {
        const chip = event.target.closest('[data-promo-code]');
        if (chip) {
          applyPromo(chip.dataset.promoCode);
          return;
        }
      });
    });
    ['#promoStatus', '#checkoutPromoStatus'].forEach(selector => {
      const status = $(selector);
      if (!status) return;
      status.addEventListener('click', event => {
        if (event.target.closest('[data-clear-promo]')) clearPromo();
      });
    });
    const toCheckout = $('#btnToCheckout');
    if (toCheckout) {
      toCheckout.addEventListener('click', () => {
        if (!cart.length) {
          showToast('Keranjang masih kosong.');
          return;
        }
        renderCheckout();
        navigate('checkout');
      });
    }

    // Checkout
    const checkoutBack = $('#btnCheckoutBack');
    if (checkoutBack) checkoutBack.addEventListener('click', () => navigate('cart'));

    const editAddress = $('#btnEditAddress');
    if (editAddress) editAddress.addEventListener('click', openAddressModal);
    const addressCard = $('#addressCard');
    if (addressCard) addressCard.addEventListener('click', openAddressModal);
    const addressClose = $('#btnAddressClose');
    if (addressClose) addressClose.addEventListener('click', closeAddressModal);
    const addAddress = $('#btnAddAddress');
    if (addAddress) addAddress.addEventListener('click', () => openAddressForm(''));
    const cancelAddress = $('#btnCancelAddress');
    if (cancelAddress) cancelAddress.addEventListener('click', hideAddressForm);
    const addressForm = $('#addressForm');
    if (addressForm) {
      addressForm.addEventListener('submit', event => {
        event.preventDefault();
        saveAddressForm();
      });
    }
    const addressList = $('#addressList');
    if (addressList) {
      addressList.addEventListener('click', event => {
        const edit = event.target.closest('[data-address-edit]');
        if (edit) {
          event.stopPropagation();
          openAddressForm(edit.dataset.addressEdit);
          return;
        }
        const del = event.target.closest('[data-address-delete]');
        if (del) {
          event.stopPropagation();
          deleteAddress(del.dataset.addressDelete);
          return;
        }
        const option = event.target.closest('[data-address-select]');
        if (option) selectAddress(option.dataset.addressSelect);
      });
    }
    const addressModal = $('#addressModal');
    if (addressModal) {
      addressModal.addEventListener('click', event => {
        if (event.target === addressModal) closeAddressModal();
      });
    }

    $$('input[name="delivery"]').forEach(radio => {
      radio.addEventListener('change', () => {
        $$('.option-card[data-delivery]').forEach(card => card.classList.remove('selected'));
        const card = radio.closest('.option-card');
        if (card) card.classList.add('selected');
        deliveryMethod = radio.value;
        deliveryFee = Number((card && card.dataset.fee) || 0);
        renderCheckout();
      });
    });
    $$('input[name="payment"]').forEach(radio => {
      radio.addEventListener('change', () => {
        $$('.option-card[data-pay]').forEach(card => card.classList.remove('selected'));
        const card = radio.closest('.option-card');
        if (card) card.classList.add('selected');
        paymentMethod = radio.value;
        renderCheckout();
      });
    });

    const paymentClose = $('#btnPaymentClose');
    if (paymentClose) paymentClose.addEventListener('click', closePaymentModal);
    const paymentCancel = $('#btnPaymentCancel');
    if (paymentCancel) paymentCancel.addEventListener('click', closePaymentModal);
    const paymentModal = $('#paymentModal');
    if (paymentModal) {
      paymentModal.addEventListener('click', event => {
        if (event.target === paymentModal) closePaymentModal();
      });
    }
    const confirmPayment = $('#btnConfirmPayment');
    if (confirmPayment) confirmPayment.addEventListener('click', completePayment);
    const paymentContent = $('#paymentContent');
    if (paymentContent) {
      paymentContent.addEventListener('click', event => {
        const copy = event.target.closest('[data-copy]');
        if (!copy) return;
        copyText(copy.dataset.copy)
          .then(() => showToast('Nomor rekening disalin.'))
          .catch(() => showToast('Gagal menyalin. Salin manual ya.'));
      });
    }

    const pay = $('#btnPay');
    if (pay) {
      pay.addEventListener('click', () => {
        if (!cart.length) {
          showToast('Keranjang kosong. Pilih buket dulu.');
          navigate('home');
          return;
        }
        if (deliveryMethod === 'Diantar' && !addressLine(selectedAddress())) {
          showToast('Lengkapi alamat pengiriman dulu.');
          openAddressModal();
          return;
        }

        openPaymentModal();
      });
    }

    // Success
    const track = $('#btnTrack');
    if (track) {
      track.addEventListener('click', () => {
        const id = currentOrderId || (latestOrder() || {}).id || '';
        navigate(id ? 'track/' + id : 'track');
      });
    }
    const backHome = $('#btnBackHome');
    if (backHome) backHome.addEventListener('click', () => navigate('home'));

    // Track order
    const homeTrack = $('#btnHomeTrack');
    if (homeTrack) {
      homeTrack.addEventListener('click', () => {
        const id = currentOrderId || (latestOrder() || {}).id || '';
        navigate(id ? 'track/' + id : 'track');
      });
    }
    const trackBack = $('#btnTrackBack');
    if (trackBack) trackBack.addEventListener('click', () => navigate('home'));
    const trackStart = $('#btnTrackStart');
    if (trackStart) trackStart.addEventListener('click', () => navigate('home'));
    const trackAdvance = $('#btnAdvanceStatus');
    if (trackAdvance) {
      trackAdvance.addEventListener('click', () => {
        if (trackingId) advanceOrderStatus(trackingId);
      });
    }
    const trackReorder = $('#btnTrackReorder');
    if (trackReorder) {
      trackReorder.addEventListener('click', () => {
        const order = loadOrders().find(entry => entry.id === trackingId);
        if (order) reorder(order);
        else showToast('Pesanan tidak ditemukan.');
      });
    }
    const trackList = $('#trackOrderList');
    if (trackList) {
      trackList.addEventListener('click', event => {
        const button = event.target.closest('[data-track-order]');
        if (!button) return;
        navigate('track/' + button.dataset.trackOrder);
      });
    }
    const trackSearch = $('#btnTrackSearch');
    if (trackSearch) {
      trackSearch.addEventListener('click', () => {
        const input = $('#trackSearchInput');
        let query = String((input && input.value) || '').replace(/^#/, '').trim().toUpperCase();
        if (!query) {
          showToast('Masukkan nomor pesanan dulu.');
          return;
        }
        if (/^\d+$/.test(query)) query = 'BB-' + query;
        const order = loadOrders().find(entry => entry.id.toUpperCase() === query);
        if (!order) {
          showToast(`Pesanan #${query} tidak ditemukan.`);
          return;
        }
        if (input) input.value = '';
        navigate('track/' + order.id);
      });
    }
    const trackSearchInput = $('#trackSearchInput');
    if (trackSearchInput) {
      trackSearchInput.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        if (trackSearch) trackSearch.click();
      });
    }
  }

  // ------- INIT -------
  document.addEventListener('DOMContentLoaded', () => {
    renderUser();
    renderProducts();
    renderDetail();
    renderCart();
    renderCheckout();
    bind();

    const route = parseRoute();
    if (route) {
      applyRoute(route);
    } else {
      let seen = false;
      try { seen = sessionStorage.getItem('bb_entered') === '1'; } catch (err) { /* ignore */ }
      navigate(seen ? 'home' : 'splash', { replace: true });
    }
  });
})();
