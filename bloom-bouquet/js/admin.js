/* =========================================
   Bloom Bouquet - Admin Panel (LocalStorage)
   ========================================= */
(() => {
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  const tableBody = $('#adminTableBody');
  const emptyEl = $('#adminEmpty');
  const modal = $('#productModal');
  const confirmModal = $('#confirmModal');
  const form = $('#productForm');
  const toastEl = $('#toast');
  let deleteId = null;

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    render();
  });

  function bindEvents() {
    $('#addProductBtn').addEventListener('click', () => openForm());
    $('#closeProductModal').addEventListener('click', closeForm);
    $('#cancelProductBtn').addEventListener('click', closeForm);
    form.addEventListener('submit', handleSave);

    $('#closeConfirmModal').addEventListener('click', closeConfirm);
    $('#cancelDeleteBtn').addEventListener('click', closeConfirm);
    $('#confirmDeleteBtn').addEventListener('click', handleDelete);

    [modal, confirmModal].forEach(m => {
      m.addEventListener('click', (e) => { if (e.target === m) m === modal ? closeForm() : closeConfirm(); });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeForm(); closeConfirm(); }
    });
  }

  function render() {
    const products = loadProducts();
    renderStats(products);
    renderCategoryDatalist(products);

    if (!products.length) {
      tableBody.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    emptyEl.classList.add('hidden');
    tableBody.innerHTML = products.map(p => `
      <tr>
        <td>
          <div class="admin-product">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=200&q=80';">
            <div>
              <div class="name">${escapeHtml(p.name)}</div>
              <div class="desc">${escapeHtml(p.description || '')}</div>
            </div>
          </div>
        </td>
        <td><span class="table-badge">${escapeHtml(p.category || '-')}</span></td>
        <td><strong>${formatRupiah(p.price)}</strong></td>
        <td>${p.badge ? `<span class="table-badge active">${escapeHtml(p.badge)}</span>` : '<span class="table-badge">-</span>'}</td>
        <td>
          <div class="table-actions">
            <button class="action-btn edit" data-edit="${escapeHtml(p.id)}">Edit</button>
            <button class="action-btn delete" data-del="${escapeHtml(p.id)}">Hapus</button>
          </div>
        </td>
      </tr>
    `).join('');

    $$('[data-edit]').forEach(b => b.addEventListener('click', () => openForm(b.dataset.edit)));
    $$('[data-del]').forEach(b => b.addEventListener('click', () => openConfirm(b.dataset.del)));
  }

  function renderStats(products) {
    $('#statTotal').textContent = products.length;
    const cats = new Set(products.map(p => p.category).filter(Boolean));
    $('#statCategories').textContent = cats.size;
    const avg = products.length ? Math.round(products.reduce((s, p) => s + Number(p.price || 0), 0) / products.length) : 0;
    $('#statAvg').textContent = formatRupiah(avg);
  }

  function renderCategoryDatalist(products) {
    const cats = [...new Set(products.map(p => p.category).filter(Boolean))];
    $('#categoryList').innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">`).join('');
  }

  function openForm(id) {
    form.reset();
    $('#productId').value = '';
    $('#productModalTitle').textContent = 'Tambah Buket';
    if (id) {
      const p = getProductById(id);
      if (!p) return;
      $('#productModalTitle').textContent = 'Edit Buket';
      $('#productId').value = p.id;
      $('#productName').value = p.name;
      $('#productCategory').value = p.category;
      $('#productPrice').value = p.price;
      $('#productImage').value = p.image;
      $('#productDescription').value = p.description;
      $('#productBadge').value = p.badge || '';
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeForm() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function handleSave(e) {
    e.preventDefault();
    const fd = new FormData(form);
    const id = fd.get('id').toString().trim();
    const product = {
      id: id || uid(),
      name: fd.get('name').toString().trim(),
      category: fd.get('category').toString().trim(),
      price: Math.max(0, Number(fd.get('price'))),
      image: fd.get('image').toString().trim(),
      description: fd.get('description').toString().trim(),
      badge: fd.get('badge').toString().trim()
    };

    if (!product.name || !product.category || !product.image) {
      showToast('Lengkapi semua field wajib');
      return;
    }

    const products = loadProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx >= 0) {
      products[idx] = { ...products[idx], ...product };
      showToast('Produk berhasil diperbarui');
    } else {
      products.unshift(product);
      showToast('Produk berhasil ditambahkan');
    }
    saveProducts(products);
    closeForm();
    render();
  }

  function openConfirm(id) {
    deleteId = id;
    confirmModal.classList.add('open');
    confirmModal.setAttribute('aria-hidden', 'false');
  }
  function closeConfirm() {
    deleteId = null;
    confirmModal.classList.remove('open');
    confirmModal.setAttribute('aria-hidden', 'true');
  }
  function handleDelete() {
    if (!deleteId) return;
    const products = loadProducts().filter(p => p.id !== deleteId);
    saveProducts(products);
    // also clean cart
    saveCart(loadCart().filter(i => i.id !== deleteId));
    closeConfirm();
    render();
    showToast('Produk berhasil dihapus');
  }

  let toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }
})();
