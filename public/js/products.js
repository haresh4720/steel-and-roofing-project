document.addEventListener('DOMContentLoaded', async () => {
  await SVS.loadWishlistIds();
  const grid = document.getElementById('productsGrid');
  SVS.bindProductCardActions(grid);

  const params = new URLSearchParams(window.location.search);
  let state = {
    search: params.get('search') || '',
    category: params.get('category') || '',
    stock: params.get('stock') || '',
    sort: params.get('sort') || 'featured',
    page: Math.max(parseInt(params.get('page'), 10) || 1, 1),
    limit: 12,
  };

  // Load categories dropdown
  try {
    const data = await SVS.api('/api/categories');
    const sel = document.getElementById('filterCategory');
    sel.innerHTML =
      '<option value="">All Categories</option>' +
      (data.categories || [])
        .map((c) => `<option value="${SVS.escapeHtml(c.slug)}">${SVS.escapeHtml(c.name)} (${c.product_count})</option>`)
        .join('');
    sel.value = state.category;
  } catch {
    // ignore
  }

  document.getElementById('filterSearch').value = state.search;
  document.getElementById('filterStock').value = state.stock;
  document.getElementById('filterSort').value = state.sort;

  function syncUrl() {
    const q = new URLSearchParams();
    if (state.search) q.set('search', state.search);
    if (state.category) q.set('category', state.category);
    if (state.stock) q.set('stock', state.stock);
    if (state.sort && state.sort !== 'featured') q.set('sort', state.sort);
    if (state.page > 1) q.set('page', String(state.page));
    const newUrl = `${window.location.pathname}${q.toString() ? '?' + q.toString() : ''}`;
    window.history.replaceState({}, '', newUrl);
  }

  async function loadProducts() {
    syncUrl();
    grid.innerHTML = Array(4)
      .fill(
        `<div class="col-sm-6 col-lg-4 col-xl-3"><div class="svs-card p-3"><div class="skeleton mb-3" style="height:170px;"></div><div class="skeleton mb-2" style="height:18px;width:70%;"></div><div class="skeleton" style="height:14px;width:45%;"></div></div></div>`
      )
      .join('');

    try {
      const qs = new URLSearchParams({
        page: String(state.page),
        limit: String(state.limit),
        sort: state.sort,
      });
      if (state.search) qs.set('search', state.search);
      if (state.category) qs.set('category', state.category);
      if (state.stock) qs.set('stock', state.stock);

      const data = await SVS.api(`/api/products?${qs.toString()}`);
      const list = data.products || [];
      const pg = data.pagination || { page: 1, totalPages: 1, total: 0 };

      document.getElementById('catalogSummary').textContent = `Showing ${list.length} of ${pg.total} product(s)`;

      if (!list.length) {
        grid.innerHTML = `
          <div class="col-12">
            <div class="svs-empty-state">
              <i class="bi bi-search"></i>
              <h3 class="h5 fw-bold text-navy">No matching products found</h3>
              <p class="text-muted small mb-3">Try clearing filters or send us a custom size enquiry for specialized steel.</p>
              <a href="/custom-size.html" class="btn btn-orange btn-sm">Submit Custom Size Request</a>
            </div>
          </div>`;
      } else {
        grid.innerHTML = list.map((p) => SVS.renderProductCard(p)).join('');
      }

      renderPagination(pg);
    } catch (err) {
      grid.innerHTML = `<div class="col-12"><div class="alert alert-danger">${SVS.escapeHtml(err.message)}</div></div>`;
    }
  }

  function renderPagination(pg) {
    const ul = document.getElementById('catalogPagination');
    if (pg.totalPages <= 1) {
      ul.innerHTML = '';
      return;
    }
    let html = `<li class="page-item ${pg.page <= 1 ? 'disabled' : ''}">
      <button class="page-link" data-page="${pg.page - 1}">Previous</button></li>`;
    for (let i = 1; i <= pg.totalPages; i++) {
      html += `<li class="page-item ${i === pg.page ? 'active' : ''}">
        <button class="page-link" data-page="${i}">${i}</button></li>`;
    }
    html += `<li class="page-item ${pg.page >= pg.totalPages ? 'disabled' : ''}">
      <button class="page-link" data-page="${pg.page + 1}">Next</button></li>`;
    ul.innerHTML = html;

    ul.querySelectorAll('button[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Number(btn.dataset.page);
        if (next >= 1 && next <= pg.totalPages && next !== state.page) {
          state.page = next;
          loadProducts();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });
  }

  document.getElementById('catalogFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = document.getElementById('filterSearch').value.trim();
    state.category = document.getElementById('filterCategory').value;
    state.stock = document.getElementById('filterStock').value;
    state.sort = document.getElementById('filterSort').value;
    state.page = 1;
    loadProducts();
  });

  ['filterCategory', 'filterStock', 'filterSort'].forEach((id) => {
    document.getElementById(id).addEventListener('change', () => {
      state.search = document.getElementById('filterSearch').value.trim();
      state.category = document.getElementById('filterCategory').value;
      state.stock = document.getElementById('filterStock').value;
      state.sort = document.getElementById('filterSort').value;
      state.page = 1;
      loadProducts();
    });
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    state = { search: '', category: '', stock: '', sort: 'featured', page: 1, limit: 12 };
    document.getElementById('filterSearch').value = '';
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterStock').value = '';
    document.getElementById('filterSort').value = 'featured';
    loadProducts();
  });

  loadProducts();
});
