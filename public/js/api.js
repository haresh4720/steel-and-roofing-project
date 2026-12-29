/* ==========================================================================
   Sri Velan Steels and Roofing — Shared API, Auth, Toast & Formatter Utilities
   ========================================================================== */

const SVS = (() => {
  const COMPARE_KEY = 'svs_compare_ids';
  let cachedUser = undefined;
  let userPromise = null;
  let cachedSettings = null;
  let cachedWishlistIds = new Set();

  async function api(url, options = {}) {
    const fetchOpts = {
      credentials: 'same-origin',
      headers: { ...(options.headers || {}) },
      ...options,
    };

    if (options.body && !(options.body instanceof FormData)) {
      fetchOpts.headers['Content-Type'] = 'application/json';
      fetchOpts.body = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
    }

    const res = await fetch(url, fetchOpts);
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = { success: false, message: 'Unexpected server response.' };
    }

    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatINR(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function stockBadgeClass(status) {
    const map = {
      'In Stock': 'badge-stock-in',
      'Low Stock': 'badge-stock-low',
      'Made to Order': 'badge-stock-order',
      'Out of Stock': 'badge-stock-out',
    };
    return map[status] || 'badge-stock-in';
  }

  function statusBadgeClass(status) {
    return `status-${String(status || 'pending').toLowerCase().replace(/\s+/g, '-')}`;
  }

  function typeLabel(type) {
    const map = {
      quotation: 'Quotation',
      bulk_order: 'Bulk Order',
      custom_size: 'Custom Size',
    };
    return map[type] || type;
  }

  function starsHtml(rating) {
    const r = Math.round(Number(rating) || 0);
    let html = '<span class="svs-stars" aria-label="' + r + ' out of 5 stars">';
    for (let i = 1; i <= 5; i++) {
      html += `<i class="bi ${i <= r ? 'bi-star-fill' : 'bi-star'}"></i>`;
    }
    html += '</span>';
    return html;
  }

  function toast(message, type = 'success') {
    let container = document.getElementById('svs-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'svs-toast-container';
      container.className = 'toast-container svs-toast-container';
      document.body.appendChild(container);
    }

    const bgMap = {
      success: 'text-bg-success',
      error: 'text-bg-danger',
      danger: 'text-bg-danger',
      warning: 'text-bg-warning',
      info: 'text-bg-primary',
    };
    const iconMap = {
      success: 'bi-check-circle-fill',
      error: 'bi-exclamation-triangle-fill',
      danger: 'bi-exclamation-triangle-fill',
      warning: 'bi-exclamation-circle-fill',
      info: 'bi-info-circle-fill',
    };

    const el = document.createElement('div');
    el.className = `toast align-items-center ${bgMap[type] || bgMap.info} border-0 shadow`;
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'assertive');
    el.innerHTML = `
      <div class="d-flex">
        <div class="toast-body d-flex align-items-center gap-2">
          <i class="bi ${iconMap[type] || iconMap.info}"></i>
          <span>${escapeHtml(message)}</span>
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;
    container.appendChild(el);
    const bsToast = new bootstrap.Toast(el, { delay: 3600 });
    bsToast.show();
    el.addEventListener('hidden.bs.toast', () => el.remove());
  }

  async function getCurrentUser(force = false) {
    if (cachedUser !== undefined && !force) return cachedUser;
    if (userPromise && !force) return userPromise;
    userPromise = (async () => {
      try {
        const data = await api('/api/auth/session');
        cachedUser = data.user || null;
      } catch {
        cachedUser = null;
      } finally {
        userPromise = null;
      }
      return cachedUser;
    })();
    return userPromise;
  }

  async function getSettings() {
    if (cachedSettings) return cachedSettings;
    try {
      const data = await api('/api/settings/public');
      cachedSettings = data.settings || {};
    } catch {
      cachedSettings = {
        business_name: 'Sri Velan Steels and Roofing',
        phone_primary: '99441 29639',
        phone_secondary: '96554 43375',
        whatsapp_number: '919944129639',
        email: 'sales@srivelansteels.com',
        address: 'Opposite to Amman Arul Mahal, Erode Road, Anandankovil, Karur, Tamil Nadu - 639008',
      };
    }
    return cachedSettings;
  }

  // ---------- Compare List (LocalStorage, max 3) ----------
  function getCompareIds() {
    try {
      const arr = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
      return Array.isArray(arr) ? arr.map(Number).filter((n) => n > 0).slice(0, 3) : [];
    } catch {
      return [];
    }
  }

  function setCompareIds(ids) {
    const clean = [...new Set(ids.map(Number).filter((n) => n > 0))].slice(0, 3);
    localStorage.setItem(COMPARE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new CustomEvent('svs:compare-changed', { detail: clean }));
    return clean;
  }

  function toggleCompare(productId) {
    const id = Number(productId);
    const ids = getCompareIds();
    if (ids.includes(id)) {
      setCompareIds(ids.filter((x) => x !== id));
      toast('Removed from comparison list.', 'info');
      return false;
    }
    if (ids.length >= 3) {
      toast('You can compare up to 3 products at a time. Remove one to add another.', 'warning');
      return false;
    }
    setCompareIds([...ids, id]);
    toast('Added to product comparison!', 'success');
    return true;
  }

  // ---------- Wishlist Helpers ----------
  async function loadWishlistIds() {
    const user = await getCurrentUser();
    if (!user) {
      cachedWishlistIds = new Set();
      return cachedWishlistIds;
    }
    try {
      const data = await api('/api/wishlist');
      cachedWishlistIds = new Set(data.productIds || []);
    } catch {
      cachedWishlistIds = new Set();
    }
    window.dispatchEvent(new CustomEvent('svs:wishlist-changed', { detail: cachedWishlistIds.size }));
    return cachedWishlistIds;
  }

  function isWishlisted(productId) {
    return cachedWishlistIds.has(Number(productId));
  }

  async function toggleWishlist(productId) {
    const user = await getCurrentUser();
    if (!user) {
      toast('Please log in to save items to your wishlist.', 'warning');
      setTimeout(() => {
        window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      }, 700);
      return null;
    }
    const id = Number(productId);
    if (cachedWishlistIds.has(id)) {
      const res = await api(`/api/wishlist/${id}`, { method: 'DELETE' });
      cachedWishlistIds.delete(id);
      window.dispatchEvent(new CustomEvent('svs:wishlist-changed', { detail: res.count }));
      toast('Removed from wishlist.', 'info');
      return false;
    } else {
      const res = await api('/api/wishlist', { method: 'POST', body: { product_id: id } });
      cachedWishlistIds.add(id);
      window.dispatchEvent(new CustomEvent('svs:wishlist-changed', { detail: res.count }));
      toast(res.message, 'success');
      return true;
    }
  }

  function renderProductCard(p) {
    const wished = isWishlisted(p.id);
    const compared = getCompareIds().includes(Number(p.id));
    return `
      <div class="col-sm-6 col-lg-4 col-xl-3">
        <article class="svs-card svs-prod-card">
          <div class="svs-prod-img-wrap">
            <a href="/product-detail.html?id=${p.id}" aria-label="View ${escapeHtml(p.name)}">
              <img src="${escapeHtml(p.primary_image || '/images/cat-structural-steel.jpg')}"
                   alt="${escapeHtml(p.name)}" loading="lazy" />
            </a>
            <div class="svs-prod-actions-overlay">
              <button type="button"
                      class="svs-prod-mini-btn js-wish-btn ${wished ? 'wish-active' : ''}"
                      data-id="${p.id}"
                      title="${wished ? 'Remove from wishlist' : 'Add to wishlist'}"
                      aria-label="Toggle wishlist for ${escapeHtml(p.name)}">
                <i class="bi ${wished ? 'bi-heart-fill' : 'bi-heart'}"></i>
              </button>
              <button type="button"
                      class="svs-prod-mini-btn js-compare-btn ${compared ? 'active' : ''}"
                      data-id="${p.id}"
                      title="${compared ? 'Remove from compare' : 'Add to compare'}"
                      aria-label="Compare ${escapeHtml(p.name)}">
                <i class="bi bi-arrow-left-right"></i>
              </button>
            </div>
            <span class="badge ${stockBadgeClass(p.stock_status)} position-absolute bottom-0 start-0 m-2 fw-semibold">
              ${escapeHtml(p.stock_status)}
            </span>
          </div>
          <div class="p-3 d-flex flex-column flex-grow-1">
            <div class="small text-orange fw-semibold mb-1">${escapeHtml(p.category_name || '')}</div>
            <h3 class="h6 fw-bold mb-1">
              <a href="/product-detail.html?id=${p.id}" class="text-decoration-none text-navy stretched-link-ignore">
                ${escapeHtml(p.name)}
              </a>
            </h3>
            <div class="small text-muted mb-2">SKU: ${escapeHtml(p.sku)}</div>
            <div class="mt-auto pt-2 border-top d-flex align-items-baseline justify-content-between gap-2">
              <div>
                <span class="svs-price">${formatINR(p.price)}</span>
                <span class="svs-unit d-block">${escapeHtml(p.unit)}</span>
              </div>
              <a href="/request-quote.html?product=${p.id}" class="btn btn-sm btn-orange">
                <i class="bi bi-file-earmark-text"></i> Quote
              </a>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  function bindProductCardActions(root = document) {
    root.addEventListener('click', async (e) => {
      const wishBtn = e.target.closest('.js-wish-btn');
      if (wishBtn) {
        e.preventDefault();
        const id = Number(wishBtn.dataset.id);
        try {
          const added = await toggleWishlist(id);
          if (added !== null) {
            document.querySelectorAll(`.js-wish-btn[data-id="${id}"]`).forEach((b) => {
              b.classList.toggle('wish-active', added);
              b.innerHTML = `<i class="bi ${added ? 'bi-heart-fill' : 'bi-heart'}"></i>`;
            });
          }
        } catch (err) {
          toast(err.message, 'danger');
        }
        return;
      }

      const cmpBtn = e.target.closest('.js-compare-btn');
      if (cmpBtn) {
        e.preventDefault();
        const id = Number(cmpBtn.dataset.id);
        toggleCompare(id);
        const ids = getCompareIds();
        document.querySelectorAll(`.js-compare-btn[data-id="${id}"]`).forEach((b) => {
          b.classList.toggle('active', ids.includes(id));
        });
      }
    });
  }

  return {
    api,
    escapeHtml,
    formatINR,
    formatDate,
    stockBadgeClass,
    statusBadgeClass,
    typeLabel,
    starsHtml,
    toast,
    getCurrentUser,
    getSettings,
    getCompareIds,
    setCompareIds,
    toggleCompare,
    loadWishlistIds,
    isWishlisted,
    toggleWishlist,
    renderProductCard,
    bindProductCardActions,
  };
})();
