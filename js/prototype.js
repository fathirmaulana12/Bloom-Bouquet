/* ==========================================
   BLOOM BOUQUET STUDIO - Showcase interactions
   Used by prototype.html (8-screen gallery)
   ========================================== */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const PRODUCTS = loadProducts();

  // Design screens start with the two bouquets shown in the Figma cart.
  let activeCategory = 'Semua';
  let searchQuery = '';
  let selectedProductId = (PRODUCTS.find(p => p.id === 'p2') || PRODUCTS[0] || {}).id;
  let cart = [
    { id: 'p2', qty: 1 },
    { id: 'p1', qty: 1 }
  ].filter(item => PRODUCTS.some(p => p.id === item.id));
  let promoApplied = false;
  let deliveryMethod = 'Diantar';
  let deliveryFee = SHIPPING_FEE;
  let paymentMethod = 'QRIS';
  let favs = new Set(['p2']);
  let orderSeq = 24061;

  function getProduct(id) {
    return PRODUCTS.find(p => p.id === id);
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
  function discountAmount() {
    if (!promoApplied) return 0;
    return Math.min(Math.round(cartSubtotal() * 0.2), 30000);
  }
  function formatTime(date = new Date()) {
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }
  function scrollToScreen(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    el.classList.add('highlight');
    setTimeout(() => el.classList.remove('highlight'), 900);
  }

  let toastTimer;
  function showToast(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  // ------- HOME PRODUCTS -------
  function renderProducts() {
    const grid = $('#productGrid');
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
      grid.innerHTML = '<div class="empty-products">Buket tidak ditemukan. Coba kata kunci lain.</div>';
      return;
    }

    grid.innerHTML = list.map(product => {
      const liked = favs.has(product.id);
      return `
      <article class="product-card" data-open="${escapeHtml(product.id)}">
        <div class="product-media">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
          ${product.badge ? `<span class="product-badge">${escapeHtml(product.badge)}</span>` : ''}
          <button class="card-fav ${liked ? 'liked' : ''}" data-fav="${escapeHtml(product.id)}" aria-label="Favorit">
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

  // ------- DETAIL -------
  function renderDetail() {
    const product = getProduct(selectedProductId) || PRODUCTS[0];
    if (!product) return;
    $('#detailImg').src = product.image;
    $('#detailImg').alt = product.name;
    $('#detailCat').textContent = product.category;
    $('#detailName').textContent = product.name;
    $('#detailRating').textContent = product.rating;
    $('#detailReviews').textContent = `(${product.reviews} ulasan)`;
    $('#detailDesc').textContent = product.desc + ' Dirangkai cantik dengan wrapping premium dan pita elegan.';
    $('#detailPrice').textContent = formatRupiah(product.price);
    syncFavIcon();
  }

  function syncFavIcon() {
    const liked = favs.has(selectedProductId);
    const icon = $('#favIcon');
    icon.setAttribute('fill', liked ? '#E07A7A' : 'none');
    icon.setAttribute('stroke', liked ? '#E07A7A' : 'currentColor');
    $('#btnFav').classList.toggle('liked', liked);
    $('#btnFav').style.background = liked ? '#FFF1F1' : '';
  }

  // ------- CART -------
  function renderCart() {
    const wrap = $('#cartItems');
    if (!cart.length) {
      wrap.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 6h15l-1.5 9h-13z"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M6 6L5 3H2"/></svg>
          </div>
          <p>Keranjangmu masih kosong.</p>
          <p style="margin-top:6px;font-size:.7rem;color:#A89A92;">Yuk pilih buket favoritmu!</p>
        </div>`;
    } else {
      wrap.innerHTML = cart.map(item => {
        const product = getProduct(item.id);
        if (!product) return '';
        return `
        <div class="cart-item">
          <img class="cart-item-img" src="${product.image}" alt="${escapeHtml(product.name)}">
          <div class="cart-item-info">
            <p class="cart-item-name">${escapeHtml(product.name)}</p>
            <p class="cart-item-variant">Ukuran standar &middot; Pita cantik</p>
            <p class="cart-item-price">${formatRupiah(product.price)}</p>
          </div>
          <div class="qty-control">
            <button class="qty-btn" data-qty="${product.id}" data-delta="-1" aria-label="Kurangi">&minus;</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" data-qty="${product.id}" data-delta="1" aria-label="Tambah">+</button>
          </div>
        </div>`;
      }).join('');
    }

    const subtotal = cartSubtotal();
    const discount = discountAmount();
    const total = Math.max(0, subtotal + SHIPPING_FEE - discount);

    $('#cartSubtotal').textContent = formatRupiah(subtotal);
    $('#cartShipping').textContent = formatRupiah(SHIPPING_FEE);
    $('#cartDiscount').textContent = discount > 0 ? `- ${formatRupiah(discount)}` : '-Rp0';
    $('#cartTotal').textContent = formatRupiah(total);
    $('#discountRow').style.display = discount > 0 ? 'flex' : 'none';
    $('#cartCountPill').textContent = `${cartCount()} item`;

    const badge = $('#navCartBadge');
    badge.textContent = cartCount();
    badge.classList.toggle('show', cartCount() > 0);
  }

  // ------- CHECKOUT -------
  function renderCheckout() {
    const subtotal = cartSubtotal();
    const discount = discountAmount();
    const total = Math.max(0, subtotal + deliveryFee - discount);
    $('#coSubtotal').textContent = formatRupiah(subtotal);
    $('#coShipping').textContent = deliveryFee === 0 ? 'Gratis' : formatRupiah(deliveryFee);
    $('#coTotal').textContent = formatRupiah(total);
  }

  // ------- SUCCESS -------
  function renderSuccess() {
    const now = new Date();
    const eta = new Date(now.getTime() + 45 * 60000);
    const etaString = eta.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    $('#successOrderId').textContent = '#BB-' + orderSeq;
    $('#timePaid').textContent = formatTime(now);
    $('#timeArranged').textContent = 'Sedang diproses';
    $('#trackingEta').textContent = deliveryMethod === 'Diantar'
      ? `Estimasi tiba ${etaString}`
      : 'Siap diambil hari ini';
    $('#timeDelivery').textContent = deliveryMethod === 'Diantar' ? 'Menunggu kurir' : 'Ambil di studio';
    $('#timeArrived').textContent = '-';

    $$('#timeline .timeline-item').forEach((item, index) => {
      item.classList.remove('done', 'active');
      if (index === 0) item.classList.add('done');
      if (index === 1) item.classList.add('active');
      const dot = item.querySelector('.timeline-dot');
      dot.innerHTML = index === 0
        ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6L9 17l-5-5"/></svg>'
        : (index === 1 ? '<span class="dot-pulse"></span>' : '');
    });
  }

  function advanceTracking() {
    const items = $$('#timeline .timeline-item');
    const activeIndex = items.findIndex(item => item.classList.contains('active'));
    if (activeIndex === -1) {
      const allDone = items.every(item => item.classList.contains('done'));
      showToast(allDone ? 'Pesanan sudah sampai. Terima kasih!' : 'Status pesanan diperbarui.');
      return;
    }

    const checkIcon = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6L9 17l-5-5"/></svg>';
    const active = items[activeIndex];
    active.classList.remove('active');
    active.classList.add('done');
    active.querySelector('.timeline-dot').innerHTML = checkIcon;

    const now = formatTime();
    if (activeIndex === 1) $('#timeArranged').textContent = now;
    if (activeIndex === 2) $('#timeDelivery').textContent = now;
    if (activeIndex === 3) $('#timeArrived').textContent = now;

    const next = items[activeIndex + 1];
    if (next) {
      next.classList.add('active');
      next.querySelector('.timeline-dot').innerHTML = '<span class="dot-pulse"></span>';
      showToast('Status pesanan diperbarui.');
    } else {
      showToast('Pesanan sudah sampai! Terima kasih.');
    }
  }

  // ------- ACTIONS -------
  function addToCart(id, qty = 1) {
    const product = getProduct(id);
    if (!product) return;
    const existing = cart.find(item => item.id === id);
    if (existing) existing.qty += qty;
    else cart.push({ id, qty });
    renderCart();
    renderCheckout();
    showToast(`${product.name} ditambahkan ke keranjang.`);
  }

  function setQty(id, delta) {
    const item = cart.find(entry => entry.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(entry => entry.id !== id);
    renderCart();
    renderCheckout();
  }

  function openProduct(id) {
    selectedProductId = id;
    renderDetail();
    scrollToScreen('screen-detail');
  }

  // ------- BIND -------
  function bind() {
    $('#btnStart').addEventListener('click', () => scrollToScreen('screen-onboarding'));
    $('#btnSkip').addEventListener('click', () => scrollToScreen('screen-login'));
    $('#btnNext').addEventListener('click', () => scrollToScreen('screen-login'));

    $('#btnLogin').addEventListener('click', () => {
      const email = $('#loginEmail').value.trim();
      const password = $('#loginPass').value.trim();
      if (!email || !password) {
        showToast('Isi email dan kata sandi dulu ya.');
        return;
      }
      showToast('Berhasil masuk. Selamat datang!');
      scrollToScreen('screen-home');
    });
    $('#loginForm').addEventListener('submit', event => event.preventDefault());
    $('#btnGoogle').addEventListener('click', () => {
      showToast('Login Google (simulasi) berhasil.');
      scrollToScreen('screen-home');
    });
    $('#btnForgot').addEventListener('click', () => showToast('Link reset kata sandi (simulasi) dikirim ke email.'));
    $('#btnRegister').addEventListener('click', () => showToast('Fitur daftar (simulasi). Silakan masuk dulu.'));

    $('#homeSearch').addEventListener('input', event => {
      searchQuery = event.target.value;
      renderProducts();
    });
    $('#categoryChips').addEventListener('click', event => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      $$('#categoryChips .chip').forEach(item => item.classList.remove('active'));
      chip.classList.add('active');
      activeCategory = chip.dataset.cat;
      renderProducts();
    });
    $('#btnPromo').addEventListener('click', () => {
      activeCategory = 'Populer';
      $$('#categoryChips .chip').forEach(chip => chip.classList.toggle('active', chip.dataset.cat === 'Populer'));
      renderProducts();
      showToast('Promo diskon 20% siap dipakai (kode: BLOOM20).');
    });
    $('#btnSeeAll').addEventListener('click', () => {
      activeCategory = 'Semua';
      $$('#categoryChips .chip').forEach(chip => chip.classList.toggle('active', chip.dataset.cat === 'Semua'));
      searchQuery = '';
      $('#homeSearch').value = '';
      renderProducts();
      showToast('Menampilkan semua buket.');
    });
    $('#btnAvatar').addEventListener('click', () => showToast('Profil Rina (simulasi).'));

    $('#productGrid').addEventListener('click', event => {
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

    $$('.bnav-item').forEach(button => {
      button.addEventListener('click', () => {
        $$('.bnav-item').forEach(item => item.classList.remove('active'));
        button.classList.add('active');
        const nav = button.dataset.nav;
        if (nav === 'home') scrollToScreen('screen-home');
        else if (nav === 'catalog') {
          scrollToScreen('screen-home');
          $('#homeSearch').focus();
        } else if (nav === 'cart') scrollToScreen('screen-cart');
        else if (nav === 'profile') showToast('Halaman profil (simulasi).');
      });
    });

    $('#btnDetailBack').addEventListener('click', () => scrollToScreen('screen-home'));
    $('#btnFav').addEventListener('click', () => {
      if (favs.has(selectedProductId)) {
        favs.delete(selectedProductId);
        showToast('Dihapus dari favorit.');
      } else {
        favs.add(selectedProductId);
        showToast('Ditambahkan ke favorit.');
      }
      syncFavIcon();
      renderProducts();
    });
    $('#btnAddToCart').addEventListener('click', () => {
      addToCart(selectedProductId, 1);
      scrollToScreen('screen-cart');
    });

    $('#btnCartBack').addEventListener('click', () => scrollToScreen('screen-home'));
    $('#cartItems').addEventListener('click', event => {
      const button = event.target.closest('[data-qty]');
      if (!button) return;
      setQty(button.dataset.qty, Number(button.dataset.delta));
    });
    $('#btnApplyPromo').addEventListener('click', () => {
      const code = $('#promoInput').value.trim().toUpperCase();
      if (!code) {
        showToast('Masukkan kode promo dulu.');
        return;
      }
      if (code === 'BLOOM20') {
        promoApplied = true;
        renderCart();
        renderCheckout();
        showToast('Kode BLOOM20 berhasil dipakai (diskon 20%).');
      } else {
        promoApplied = false;
        renderCart();
        renderCheckout();
        showToast('Kode promo tidak valid.');
      }
    });
    $('#btnToCheckout').addEventListener('click', () => {
      if (!cart.length) {
        showToast('Keranjang masih kosong.');
        return;
      }
      renderCheckout();
      scrollToScreen('screen-checkout');
    });

    $('#btnCheckoutBack').addEventListener('click', () => scrollToScreen('screen-cart'));
    $('#btnEditAddress').addEventListener('click', () => {
      $('#addressEdit').classList.toggle('show');
    });
    $('#btnSaveAddress').addEventListener('click', () => {
      const value = $('#addressInput').value.trim();
      if (!value) {
        showToast('Alamat tidak boleh kosong.');
        return;
      }
      $('#addressText').textContent = value;
      $('#addressEdit').classList.remove('show');
      showToast('Alamat pengiriman diperbarui.');
    });

    $$('input[name="delivery"]').forEach(radio => {
      radio.addEventListener('change', () => {
        $$('.option-card[data-delivery]').forEach(card => card.classList.remove('selected'));
        const card = radio.closest('.option-card');
        card.classList.add('selected');
        deliveryMethod = radio.value;
        deliveryFee = Number(card.dataset.fee || 0);
        renderCheckout();
      });
    });
    $$('input[name="payment"]').forEach(radio => {
      radio.addEventListener('change', () => {
        $$('.option-card[data-pay]').forEach(card => card.classList.remove('selected'));
        radio.closest('.option-card').classList.add('selected');
        paymentMethod = radio.value;
      });
    });

    $('#btnPay').addEventListener('click', () => {
      if (!cart.length) {
        showToast('Keranjang kosong. Pilih buket dulu.');
        return;
      }
      const address = $('#addressText').textContent.trim();
      if (deliveryMethod === 'Diantar' && address.length < 10) {
        showToast('Lengkapi alamat pengiriman dulu.');
        return;
      }
      orderSeq += 1;
      renderSuccess();
      showToast(`Pembayaran ${paymentMethod} berhasil! Pesanan diterima.`);
      scrollToScreen('screen-success');
      cart = [];
      promoApplied = false;
      $('#promoInput').value = '';
      renderCart();
      renderCheckout();
    });

    $('#btnTrack').addEventListener('click', advanceTracking);
    $('#btnBackHome').addEventListener('click', () => {
      scrollToScreen('screen-home');
      $$('.bnav-item').forEach(item => item.classList.toggle('active', item.dataset.nav === 'home'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderProducts();
    renderDetail();
    renderCart();
    renderCheckout();
    renderSuccess();
    bind();
  });
})();
