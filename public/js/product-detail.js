document.addEventListener('DOMContentLoaded', async () => {
  await SVS.loadWishlistIds();
  const idOrSlug = new URLSearchParams(window.location.search).get('id');
  const wrap = document.getElementById('productDetailWrap');

  if (!idOrSlug) {
    wrap.innerHTML = `<div class="svs-empty-state"><i class="bi bi-exclamation-circle"></i><h2 class="h5">Product not specified</h2><a href="/products.html" class="btn btn-orange btn-sm mt-2">Browse Catalog</a></div>`;
    return;
  }

  SVS.bindProductCardActions(document.getElementById('relatedProductsGrid'));

  try {
    const data = await SVS.api(`/api/products/${encodeURIComponent(idOrSlug)}`);
    const p = data.product;
    const related = data.related || [];
    document.title = `${p.name} — Sri Velan Steels and Roofing`;

    document.getElementById('detailBreadcrumb').innerHTML = `
      <li class="breadcrumb-item"><a href="/index.html">Home</a></li>
      <li class="breadcrumb-item"><a href="/products.html?category=${encodeURIComponent(p.category_slug)}">${SVS.escapeHtml(p.category_name)}</a></li>
      <li class="breadcrumb-item active" aria-current="page">${SVS.escapeHtml(p.name)}</li>
    `;

    const images = p.images?.length ? p.images : [{ image_url: p.primary_image, alt_text: p.name }];
    const wished = SVS.isWishlisted(p.id);
    const compared = SVS.getCompareIds().includes(Number(p.id));

    wrap.innerHTML = `
      <div class="svs-card p-3 p-md-4">
        <div class="row g-4">
          <div class="col-lg-6">
            <img src="${SVS.escapeHtml(images[0].image_url)}" alt="${SVS.escapeHtml(p.name)}" class="svs-detail-main-img mb-3" id="mainProductImg" />
            ${
              images.length > 1
                ? `<div class="d-flex gap-2 flex-wrap">
                    ${images
                      .map(
                        (img, i) => `<img src="${SVS.escapeHtml(img.image_url)}" alt="${SVS.escapeHtml(img.alt_text || p.name)}" class="svs-thumb ${i === 0 ? 'active' : ''}" data-src="${SVS.escapeHtml(img.image_url)}" />`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>

          <div class="col-lg-6 d-flex flex-column">
            <div class="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span class="badge bg-orange-soft text-orange fw-semibold">${SVS.escapeHtml(p.category_name)}</span>
              <span class="badge ${SVS.stockBadgeClass(p.stock_status)}">${SVS.escapeHtml(p.stock_status)}</span>
              <span class="small text-muted ms-auto">SKU: <strong>${SVS.escapeHtml(p.sku)}</strong></span>
            </div>

            <h1 class="h3 fw-bold text-navy mb-2">${SVS.escapeHtml(p.name)}</h1>
            ${
              p.review_count > 0
                ? `<div class="mb-3 small d-flex align-items-center gap-2">${SVS.starsHtml(p.average_rating)} <span class="text-muted">${p.average_rating} (${p.review_count} review${p.review_count > 1 ? 's' : ''})</span></div>`
                : ''
            }

            <div class="bg-light rounded-3 p-3 mb-3 border">
              <div class="small text-muted mb-1">Indicative Rate (GST & freight quoted separately)</div>
              <div class="d-flex align-items-baseline gap-2">
                <span class="fs-2 fw-bold text-navy tabular-nums">${SVS.formatINR(p.price)}</span>
                <span class="text-muted fw-medium">${SVS.escapeHtml(p.unit)}</span>
              </div>
            </div>

            <p class="text-secondary mb-4">${SVS.escapeHtml(p.description || '')}</p>

            <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
              <a href="/request-quote.html?product=${p.id}" class="btn btn-orange px-3 py-2 text-nowrap">
                <i class="bi bi-file-earmark-text me-1"></i>Request Quotation
              </a>
              <a href="/bulk-order.html?product=${p.id}" class="btn btn-navy px-3 py-2 text-nowrap">
                <i class="bi bi-truck me-1"></i>Bulk Order
              </a>
              <button type="button" class="btn ${wished ? 'btn-danger' : 'btn-outline-navy'} px-3 py-2" id="detailWishBtn" title="Wishlist" aria-label="Toggle wishlist">
                <i class="bi ${wished ? 'bi-heart-fill' : 'bi-heart'}"></i>
              </button>
              <button type="button" class="btn ${compared ? 'btn-orange' : 'btn-outline-orange'} px-3 py-2" id="detailCompareBtn" title="Compare" aria-label="Toggle compare">
                <i class="bi bi-arrow-left-right"></i>
              </button>
            </div>

            <h2 class="h6 fw-bold mb-2">Technical Specifications</h2>
            <div class="table-responsive">
              <table class="table table-sm table-striped border mb-0">
                <tbody>
                  ${
                    p.specs?.length
                      ? p.specs
                          .map(
                            (s) => `<tr><th class="small text-muted fw-semibold w-50 ps-3">${SVS.escapeHtml(s.spec_key)}</th><td class="small fw-medium">${SVS.escapeHtml(s.spec_value)}</td></tr>`
                          )
                          .join('')
                      : '<tr><td class="small text-muted p-3">Contact our sales team for detailed mill test specifications.</td></tr>'
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    // Gallery thumbnail switcher
    document.querySelectorAll('.svs-thumb').forEach((th) => {
      th.addEventListener('click', () => {
        document.getElementById('mainProductImg').src = th.dataset.src;
        document.querySelectorAll('.svs-thumb').forEach((x) => x.classList.remove('active'));
        th.classList.add('active');
      });
    });

    // Wishlist & Compare detail buttons
    document.getElementById('detailWishBtn').addEventListener('click', async () => {
      try {
        const added = await SVS.toggleWishlist(p.id);
        if (added !== null) {
          const btn = document.getElementById('detailWishBtn');
          btn.classList.toggle('btn-danger', added);
          btn.classList.toggle('btn-outline-navy', !added);
          btn.innerHTML = `<i class="bi ${added ? 'bi-heart-fill' : 'bi-heart'}"></i>`;
        }
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    });

    document.getElementById('detailCompareBtn').addEventListener('click', () => {
      SVS.toggleCompare(p.id);
      const isNow = SVS.getCompareIds().includes(Number(p.id));
      const btn = document.getElementById('detailCompareBtn');
      btn.classList.toggle('btn-orange', isNow);
      btn.classList.toggle('btn-outline-orange', !isNow);
    });

    // Reviews section
    document.getElementById('reviewsSection').style.display = 'block';
    const reviewsList = document.getElementById('productReviewsList');
    reviewsList.innerHTML = p.reviews?.length
      ? p.reviews
          .map(
            (r) => `
          <div class="svs-card p-3 mb-3">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <strong class="small text-navy">${SVS.escapeHtml(r.customer_name)}</strong>
              <span class="small text-muted">${SVS.formatDate(r.created_at)}</span>
            </div>
            <div class="mb-2">${SVS.starsHtml(r.rating)}</div>
            <p class="small text-secondary mb-0">${SVS.escapeHtml(r.comment)}</p>
          </div>`
          )
          .join('')
      : '<div class="svs-empty-state py-4"><i class="bi bi-chat-square-text fs-2"></i><p class="small text-muted mb-0">No reviews yet. Be the first to review this product!</p></div>';

    document.getElementById('productFeedbackForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = await SVS.getCurrentUser();
      if (!user) {
        SVS.toast('Please log in to submit a review.', 'warning');
        setTimeout(() => (window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`), 650);
        return;
      }
      try {
        const res = await SVS.api('/api/feedback', {
          method: 'POST',
          body: {
            product_id: p.id,
            feedback_type: 'product',
            rating: Number(document.getElementById('fbRating').value),
            comment: document.getElementById('fbComment').value.trim(),
          },
        });
        SVS.toast(res.message);
        document.getElementById('productFeedbackForm').reset();
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    });

    // Related products
    if (related.length) {
      document.getElementById('relatedSection').style.display = 'block';
      document.getElementById('relatedProductsGrid').innerHTML = related.map((r) => SVS.renderProductCard(r)).join('');
    }
  } catch (err) {
    wrap.innerHTML = `<div class="svs-empty-state"><i class="bi bi-exclamation-triangle"></i><h2 class="h5">${SVS.escapeHtml(err.message)}</h2><a href="/products.html" class="btn btn-orange btn-sm mt-2">Back to Products</a></div>`;
  }
});
