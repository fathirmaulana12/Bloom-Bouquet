/* ==========================================
   BLOOM BOUQUET STUDIO - Data & storage
   ========================================== */
const SHIPPING_FEE = 10000;
const PRODUCTS_KEY = 'bloom_products_v1';
const CART_KEY = 'bloom_cart_v1';
const FAVS_KEY = 'bloom_favs_v1';
const ORDER_KEY = 'bloom_order_seq_v1';
const USER_KEY = 'bloom_user_v1';
const ACCOUNTS_KEY = 'bloom_accounts_v1';
const ADDRESSES_KEY = 'bloom_addresses_v1';
const PROMO_KEY = 'bloom_promo_v1';
const ORDERS_KEY = 'bloom_orders_v1';

/* Foto produk diambil langsung dari layar desain Figma. */
const IMAGE_ALIASES = {
  'https://images.unsplash.com/photo-1470509037663-253afd7f0f51?auto=format&fit=crop&w=800&q=80': 'assets/flowers/sunflower.jpg',
  'https://images.unsplash.com/photo-1563241527-3004b7be0ffd?auto=format&fit=crop&w=800&q=80': 'assets/flowers/family.jpg',
  'https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80': 'assets/flowers/rose.jpg',
  'https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=800&q=80': 'assets/flowers/lily.jpg'
};

const DEFAULT_PRODUCTS = [
  {
    id: 'p1',
    name: 'Buket Matahari',
    category: 'Populer',
    price: 45000,
    rating: 4.8,
    reviews: 128,
    image: 'assets/flowers/sunflower.jpg',
    desc: 'Buket bunga matahari cerah yang membawa energi positif dan senyum bahagia.',
    description: 'Buket bunga matahari cerah yang membawa energi positif dan senyum bahagia.',
    badge: 'Terlaris'
  },
  {
    id: 'p2',
    name: 'Buket Keluarga',
    category: 'Keluarga',
    price: 89000,
    rating: 4.9,
    reviews: 96,
    image: 'assets/flowers/family.jpg',
    desc: 'Buket hangat dengan perpaduan bunga segar, cocok untuk hadiah keluarga tercinta.',
    description: 'Buket hangat dengan perpaduan bunga segar, cocok untuk hadiah keluarga tercinta.',
    badge: 'Favorit'
  },
  {
    id: 'p3',
    name: 'Buket Rustic',
    category: 'Romantis',
    price: 125000,
    rating: 4.7,
    reviews: 74,
    image: 'assets/flowers/rose.jpg',
    desc: 'Buket bernuansa hangat dengan sentuhan rustic, manis untuk momen spesial.',
    description: 'Buket bernuansa hangat dengan sentuhan rustic, manis untuk momen spesial.',
    badge: 'Baru'
  },
  {
    id: 'p4',
    name: 'Buket Pastel',
    category: 'Wisuda',
    price: 145000,
    rating: 4.8,
    reviews: 52,
    image: 'assets/flowers/lily.jpg',
    desc: 'Buket warna pastel yang lembut dan elegan untuk merayakan momen bahagia.',
    description: 'Buket warna pastel yang lembut dan elegan untuk merayakan momen bahagia.',
    badge: ''
  }
];

const DEFAULT_ADDRESSES = [
  {
    id: 'addr-rumah',
    label: 'Rumah',
    name: 'Rina Amelia',
    phone: '0812-3456-7890',
    street: 'Jl. Melati No. 12',
    city: 'Bogor Tengah',
    province: 'Jawa Barat',
    postal: '16122',
    custom: false
  },
  {
    id: 'addr-kantor',
    label: 'Kantor',
    name: 'Rina Amelia',
    phone: '0812-3456-7890',
    street: 'Jl. Pajajaran No. 88, Ruko 3',
    city: 'Bogor Timur',
    province: 'Jawa Barat',
    postal: '16143',
    custom: false
  }
];

function formatRupiah(num) {
  return 'Rp' + Number(num || 0).toLocaleString('id-ID');
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uid() {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function migrateDefaultProduct(product) {
  const fixes = {
    p1: { name: 'Buket Matahari', desc: 'Buket bunga matahari cerah yang membawa energi positif dan senyum bahagia.', category: 'Populer' },
    p2: { name: 'Buket Keluarga', desc: 'Buket hangat dengan perpaduan bunga segar, cocok untuk hadiah keluarga tercinta.', category: 'Keluarga' },
    p3: { name: 'Buket Rustic', desc: 'Buket bernuansa hangat dengan sentuhan rustic, manis untuk momen spesial.', category: 'Romantis' },
    p4: { name: 'Buket Pastel', desc: 'Buket warna pastel yang lembut dan elegan untuk merayakan momen bahagia.', category: 'Wisuda' }
  };
  const defaultImages = {
    p1: 'assets/flowers/sunflower.jpg',
    p2: 'assets/flowers/family.jpg',
    p3: 'assets/flowers/rose.jpg',
    p4: 'assets/flowers/lily.jpg'
  };
  const fix = fixes[product.id];
  if (!fix) return product;
  // Sinkronkan nama/deskripsi bawaan saat produk masih memakai foto Figma default.
  if (product.image !== defaultImages[product.id]) return product;
  return { ...product, ...fix, description: fix.desc };
}

function normalizeProduct(p) {
  const description = String(p.description || p.desc || '').trim();
  const rawImage = String(p.image || '').trim();
  const product = {
    id: String(p.id || uid()),
    name: String(p.name || 'Buket Bunga').trim(),
    category: String(p.category || 'Lainnya').trim(),
    price: Math.max(0, Number(p.price) || 0),
    rating: Number(p.rating) || 4.8,
    reviews: Number(p.reviews) || 0,
    image: IMAGE_ALIASES[rawImage] || rawImage,
    desc: description,
    description: description,
    badge: String(p.badge || '').trim()
  };
  return migrateDefaultProduct(product);
}

function loadProducts() {
  try {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return list.map(normalizeProduct);
    }
  } catch (err) {
    /* localStorage unavailable - fall back to defaults */
  }
  return DEFAULT_PRODUCTS.map(normalizeProduct);
}

function saveProducts(list) {
  try {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
  } catch (err) {
    /* ignore quota / privacy errors */
  }
}

function getProductById(id) {
  return loadProducts().find(p => p.id === id);
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .filter(item => item && item.id && Number(item.qty) > 0)
      .map(item => ({ id: String(item.id), qty: Math.max(1, Number(item.qty) || 1) }));
  } catch (err) {
    return [];
  }
}

function saveCart(list) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(list));
  } catch (err) {
    /* ignore */
  }
}

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return { name: '', email: '', avatar: '' };
    const data = JSON.parse(raw);
    return {
      name: String(data.name || '').trim(),
      email: String(data.email || '').trim(),
      avatar: String(data.avatar || '')
    };
  } catch (err) {
    return { name: '', email: '', avatar: '' };
  }
}

function saveUser(user) {
  try {
    const existing = loadUser();
    const avatar = user.avatar !== undefined ? String(user.avatar || '') : existing.avatar;
    localStorage.setItem(USER_KEY, JSON.stringify({
      name: String(user.name || '').trim(),
      email: String(user.email || '').trim(),
      avatar
    }));
  } catch (err) {
    /* ignore */
  }
}

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list
      .filter(account => account && account.email)
      .map(account => ({
        name: String(account.name || '').trim(),
        email: String(account.email || '').trim().toLowerCase(),
        passHash: String(account.passHash || ''),
        provider: account.provider === 'google' ? 'google' : 'email',
        createdAt: String(account.createdAt || ''),
        avatar: String(account.avatar || '')
      }));
  } catch (err) {
    return [];
  }
}

function saveAccounts(list) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch (err) {
    /* ignore */
  }
}

function defaultAddressBook() {
  return {
    selectedId: DEFAULT_ADDRESSES[0].id,
    list: DEFAULT_ADDRESSES.map(address => ({ ...address }))
  };
}

function loadAddressBook() {
  try {
    const raw = localStorage.getItem(ADDRESSES_KEY);
    if (!raw) return defaultAddressBook();
    const data = JSON.parse(raw);
    const list = Array.isArray(data.list)
      ? data.list
        .filter(address => address && address.id)
        .map(address => ({
          id: String(address.id),
          label: String(address.label || 'Alamat').trim(),
          name: String(address.name || '').trim(),
          phone: String(address.phone || '').trim(),
          street: String(address.street || '').trim(),
          city: String(address.city || '').trim(),
          province: String(address.province || '').trim(),
          postal: String(address.postal || '').trim(),
          custom: address.custom !== false
        }))
      : [];
    if (!list.length) return defaultAddressBook();
    const selectedId = list.some(address => address.id === data.selectedId)
      ? data.selectedId
      : list[0].id;
    return { selectedId, list };
  } catch (err) {
    return defaultAddressBook();
  }
}

function saveAddressBook(book) {
  try {
    const list = Array.isArray(book.list) ? book.list : [];
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify({
      selectedId: String(book.selectedId || ''),
      list: list.map(address => ({
        id: String(address.id || ''),
        label: String(address.label || 'Alamat').trim(),
        name: String(address.name || '').trim(),
        phone: String(address.phone || '').trim(),
        street: String(address.street || '').trim(),
        city: String(address.city || '').trim(),
        province: String(address.province || '').trim(),
        postal: String(address.postal || '').trim(),
        custom: address.custom !== false
      }))
    }));
  } catch (err) {
    /* ignore */
  }
}

function loadPromoCode() {
  try {
    return String(localStorage.getItem(PROMO_KEY) || '').trim().toUpperCase();
  } catch (err) {
    return '';
  }
}

function savePromoCode(code) {
  try {
    const value = String(code || '').trim().toUpperCase();
    if (value) localStorage.setItem(PROMO_KEY, value);
    else localStorage.removeItem(PROMO_KEY);
  } catch (err) {
    /* ignore */
  }
}

function normalizeOrder(order) {
  const items = Array.isArray(order.items)
    ? order.items
      .filter(item => item && item.id)
      .map(item => ({
        id: String(item.id),
        name: String(item.name || ''),
        qty: Math.max(1, Number(item.qty) || 1),
        price: Number(item.price) || 0,
        image: String(item.image || '')
      }))
    : [];
  const address = order.address && typeof order.address === 'object'
    ? {
      label: String(order.address.label || 'Alamat'),
      name: String(order.address.name || ''),
      phone: String(order.address.phone || ''),
      street: String(order.address.street || ''),
      city: String(order.address.city || ''),
      province: String(order.address.province || ''),
      postal: String(order.address.postal || '')
    }
    : null;
  const stage = Math.min(4, Math.max(1, Number(order.stage) || 1));
  const times = Array.isArray(order.times) ? order.times : [];
  return {
    id: String(order.id || ''),
    createdAt: String(order.createdAt || ''),
    customer: String(order.customer || ''),
    email: String(order.email || ''),
    items,
    subtotal: Number(order.subtotal) || 0,
    shipping: Number(order.shipping) || 0,
    discount: Number(order.discount) || 0,
    total: Number(order.total) || 0,
    promo: String(order.promo || ''),
    delivery: order.delivery === 'Ambil sendiri' ? 'Ambil sendiri' : 'Diantar',
    payment: ['QRIS', 'Transfer bank', 'Bayar di tempat'].includes(order.payment) ? order.payment : 'QRIS',
    address,
    stage,
    times: [0, 1, 2, 3].map(index => String(times[index] || '')),
    eta: String(order.eta || '')
  };
}

function loadOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list
      .filter(order => order && order.id)
      .map(normalizeOrder)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch (err) {
    return [];
  }
}

function saveOrders(list) {
  try {
    const orders = (Array.isArray(list) ? list : [])
      .filter(order => order && order.id)
      .slice(0, 30)
      .map(normalizeOrder);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch (err) {
    /* ignore */
  }
}

function findAccount(email) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return null;
  return loadAccounts().find(account => account.email === target) || null;
}

function upsertAccount(account) {
  const email = String(account.email || '').trim().toLowerCase();
  if (!email) return null;

  const list = loadAccounts();
  const index = list.findIndex(entry => entry.email === email);
  const current = index >= 0 ? list[index] : null;
  const next = {
    name: account.name !== undefined ? String(account.name || '').trim() : (current ? current.name : ''),
    email,
    passHash: account.passHash !== undefined ? String(account.passHash || '') : (current ? current.passHash : ''),
    provider: account.provider === 'google' ? 'google' : (current ? current.provider : 'email'),
    createdAt: current ? current.createdAt : new Date().toISOString(),
    avatar: account.avatar !== undefined ? String(account.avatar || '') : (current ? current.avatar : '')
  };

  if (index >= 0) list[index] = next;
  else list.push(next);
  saveAccounts(list);
  return next;
}

async function hashPassword(password) {
  const text = 'bloom-bouquet:' + String(password || '');
  try {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest))
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (err) {
    /* fall back to a simple hash below */
  }

  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return 'fnv1a-' + hash.toString(16).padStart(8, '0');
}

function loadFavs() {
  try {
    const raw = localStorage.getItem(FAVS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.map(String) : [];
  } catch (err) {
    return [];
  }
}

function saveFavs(list) {
  try {
    localStorage.setItem(FAVS_KEY, JSON.stringify(list));
  } catch (err) {
    /* ignore */
  }
}
