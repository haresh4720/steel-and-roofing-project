document.addEventListener('DOMContentLoaded', async () => {
  await SVS.loadWishlistIds();
  SVS.bindProductCardActions(document.getElementById('featuredProducts'));

  // Load featured categories
  try {
    const data = await SVS.api('/api/categories');
    const cats = data.categories || [];
    const wrap = document.getElementById('featuredCategories');
    wrap.innerHTML = cats
      .map(
        (c) => `
        <div class="col-6 col-md-4 col-lg">
          <a href="/products.html?category=${encodeURIComponent(c.slug)}" class="svs-card svs-cat-card">
            <div class="img-wrap">
              <img src="${SVS.escapeHtml(c.image_url || '/images/cat-structural-steel.jpg')}" alt="${SVS.escapeHtml(c.name)}" loading="lazy" />
            </div>
            <div class="p-3 text-center">
              <h3 class="h6 fw-bold mb-1 text-navy">${SVS.escapeHtml(c.name)}</h3>
              <span class="small text-muted">${c.product_count} products</span>
            </div>
          </a>
        </div>
      `
      )
      .join('');
  } catch {
    document.getElementById('featuredCategories').innerHTML =
      '<div class="col-12"><div class="alert alert-warning">Unable to load categories right now.</div></div>';
  }

  // Load featured products
  try {
    const data = await SVS.api('/api/products?featured=1&limit=8');
    const products = data.products || [];
    const wrap = document.getElementById('featuredProducts');
    wrap.innerHTML = products.length
      ? products.map((p) => SVS.renderProductCard(p)).join('')
      : '<div class="col-12 text-center text-muted py-4">No featured products yet.</div>';
  } catch {
    document.getElementById('featuredProducts').innerHTML =
      '<div class="col-12"><div class="alert alert-warning">Unable to load featured products.</div></div>';
  }

  // Load approved testimonials
  try {
    const data = await SVS.api('/api/feedback/approved?limit=6');
    const items = data.feedback || [];
    const wrap = document.getElementById('testimonialsRow');
    if (!items.length) {
      wrap.innerHTML = '<div class="col-12 text-center text-muted">Customer reviews coming soon.</div>';
    } else {
      wrap.innerHTML = items
        .slice(0, 3)
        .map(
          (f) => `
          <div class="col-md-4">
            <div class="svs-card p-4 h-100 d-flex flex-column">
              <div class="d-flex justify-content-between align-items-center mb-3">
                ${SVS.starsHtml(f.rating)}
                <span class="badge bg-orange-soft text-orange text-capitalize">${SVS.escapeHtml(f.feedback_type)}</span>
              </div>
              <p class="small text-secondary flex-grow-1 mb-3">"${SVS.escapeHtml(f.comment)}"</p>
              <div class="border-top pt-2">
                <div class="fw-bold small text-navy">${SVS.escapeHtml(f.customer_name)}</div>
                <div class="text-muted" style="font-size:0.75rem;">${SVS.escapeHtml(f.company_name || f.product_name || 'Verified Customer')}</div>
              </div>
            </div>
          </div>
        `
        )
        .join('');
    }
  } catch {
    document.getElementById('testimonialsRow').innerHTML = '';
  }

  // Flyer lightbox
  const flyerModalEl = document.getElementById('flyerModal');
  if (flyerModalEl) {
    const flyerModal = new bootstrap.Modal(flyerModalEl);
    document.querySelectorAll('.js-flyer').forEach((card) => {
      card.addEventListener('click', () => {
        const img = document.getElementById('flyerModalImg');
        img.src = card.dataset.src;
        img.alt = card.dataset.title || 'SVS Brochure';
        flyerModal.show();
      });
    });
  }
});
