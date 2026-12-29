document.addEventListener('DOMContentLoaded', async () => {
  const wrap = document.getElementById('wishlistContainer');
  const topBar = document.getElementById('wishlistTopBar');
  const user = await SVS.getCurrentUser();

  if (!user) {
    wrap.innerHTML = `
      <div class="svs-empty-state">
        <i class="bi bi-heart"></i>
        <h2 class="h5 fw-bold text-navy">Log in to view your wishlist</h2>
        <p class="small text-muted mb-3">Save roofing sheets, pipes, and steel bars across sessions.</p>
        <a href="/login.html?next=/wishlist.html" class="btn btn-orange btn-sm">Login / Register</a>
      </div>`;
    return;
  }

  async function load() {
    try {
      const data = await SVS.api('/api/wishlist');
      const items = data.items || [];
      window.dispatchEvent(new CustomEvent('svs:wishlist-changed', { detail: items.length }));

      if (!items.length) {
        topBar.setAttribute('style', 'display:none !important;');
        wrap.innerHTML = `
          <div class="svs-empty-state">
            <i class="bi bi-heart"></i>
            <h2 class="h5 fw-bold text-navy">Your wishlist is empty</h2>
            <p class="small text-muted mb-3">Click the heart icon on any product to save it here for quick quoting later.</p>
            <a href="/products.html" class="btn btn-orange btn-sm">Explore Products</a>
          </div>`;
        return;
      }

      topBar.removeAttribute('style');
      document.getElementById('wishlistCountText').textContent = `${items.length} saved product(s)`;

      wrap.innerHTML = `
        <div class="row g-4">
          ${items
            .map(
              (p) => `
            <div class="col-md-6 col-lg-4">
              <div class="svs-card p-3 h-100 d-flex flex-column">
                <div class="d-flex gap-3 mb-3">
                  <img src="${SVS.escapeHtml(p.primary_image)}" alt="${SVS.escapeHtml(p.name)}" class="rounded" style="width:96px;height:80px;object-fit:cover;flex-shrink:0;" />
                  <div class="min-w-0">
                    <div class="small text-orange fw-semibold">${SVS.escapeHtml(p.category_name)}</div>
                    <h3 class="h6 fw-bold mb-1"><a href="/product-detail.html?id=${p.id}" class="text-decoration-none text-navy">${SVS.escapeHtml(p.name)}</a></h3>
                    <span class="badge ${SVS.stockBadgeClass(p.stock_status)}">${SVS.escapeHtml(p.stock_status)}</span>
                  </div>
                </div>
                <div class="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
                  <div>
                    <span class="fw-bold text-navy tabular-nums">${SVS.formatINR(p.price)}</span>
                    <span class="small text-muted d-block">${SVS.escapeHtml(p.unit)}</span>
                  </div>
                  <div class="d-flex gap-2">
                    <a href="/request-quote.html?product=${p.id}" class="btn btn-sm btn-orange">Quote</a>
                    <button type="button" class="btn btn-sm btn-outline-danger js-rm-wish" data-id="${p.id}" title="Remove from wishlist">
                      <i class="bi bi-trash"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      wrap.querySelectorAll('.js-rm-wish').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await SVS.api(`/api/wishlist/${btn.dataset.id}`, { method: 'DELETE' });
            SVS.toast('Removed from wishlist.', 'info');
            load();
          } catch (err) {
            SVS.toast(err.message, 'danger');
          }
        });
      });
    } catch (err) {
      wrap.innerHTML = `<div class="alert alert-danger">${SVS.escapeHtml(err.message)}</div>`;
    }
  }

  load();
});
