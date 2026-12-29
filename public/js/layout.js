/* ==========================================================================
   Shared Customer Layout: Topbar, Sticky Navbar, Footer, Floating CTAs, Compare Tray
   ========================================================================== */

(async function initLayout() {
  const headerMount = document.getElementById('svs-header');
  const footerMount = document.getElementById('svs-footer');
  if (!headerMount && !footerMount) return;

  const path = window.location.pathname;
  const isActive = (target) => {
    if (target === '/' && (path === '/' || path === '/index.html')) return 'active';
    return path.includes(target) ? 'active' : '';
  };

  const [settings, user] = await Promise.all([SVS.getSettings(), SVS.getCurrentUser()]);
  const initialWish = user ? await SVS.loadWishlistIds() : new Set();

  const businessName = settings.business_name || 'Sri Velan Steels and Roofing';
  const phone1 = settings.phone_primary || '99441 29639';
  const phone2 = settings.phone_secondary || '96554 43375';
  const cleanPhone1 = phone1.replace(/\D/g, '');
  const waNum = (settings.whatsapp_number || '919944129639').replace(/\D/g, '');
  const email = settings.email || 'sales@srivelansteels.com';
  const address = settings.address || 'Opposite to Amman Arul Mahal, Erode Road, Anandankovil, Karur';

  if (headerMount) {
    headerMount.innerHTML = `
      <div class="svs-topbar py-1 d-none d-md-block">
        <div class="container d-flex justify-content-between align-items-center">
          <div class="d-flex align-items-center gap-3">
            <span><i class="bi bi-geo-alt-fill text-orange me-1"></i>Anandankovil, Erode Road, Karur</span>
            <span><i class="bi bi-clock text-orange me-1"></i>${SVS.escapeHtml(settings.business_hours || 'Mon - Sat: 8:30 AM - 7:30 PM')}</span>
          </div>
          <div class="d-flex align-items-center gap-3">
            <a href="tel:+91${cleanPhone1}"><i class="bi bi-telephone-fill text-orange me-1"></i>${SVS.escapeHtml(phone1)}</a>
            <a href="mailto:${SVS.escapeHtml(email)}"><i class="bi bi-envelope-fill text-orange me-1"></i>${SVS.escapeHtml(email)}</a>
          </div>
        </div>
      </div>

      <nav class="navbar navbar-expand-lg navbar-dark svs-navbar sticky-top" aria-label="Primary navigation">
        <div class="container">
          <a class="navbar-brand" href="/index.html">
            <span class="svs-logo-badge">${SVS.escapeHtml(settings.brand_short || 'SVS')}</span>
            <span class="lh-sm">
              <span class="d-block fs-6">${SVS.escapeHtml(businessName)}</span>
              <span class="d-block fw-normal text-white-50" style="font-size:0.68rem;">${SVS.escapeHtml(settings.tagline || 'Build Stronger... Work Smarter...')}</span>
            </span>
          </a>

          <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#svsMainNav" aria-controls="svsMainNav" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>

          <div class="collapse navbar-collapse" id="svsMainNav">
            <ul class="navbar-nav mx-auto mb-2 mb-lg-0">
              <li class="nav-item"><a class="nav-link ${isActive('/')}" href="/index.html">Home</a></li>
              <li class="nav-item"><a class="nav-link ${isActive('/products.html')}" href="/products.html">Products</a></li>
              <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle ${isActive('request-quote') || isActive('bulk-order') || isActive('custom-size') ? 'active' : ''}" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                  Enquiries
                </a>
                <ul class="dropdown-menu shadow border-0">
                  <li><a class="dropdown-item" href="/request-quote.html"><i class="bi bi-file-earmark-text me-2 text-orange"></i>Request Quotation</a></li>
                  <li><a class="dropdown-item" href="/bulk-order.html"><i class="bi bi-truck me-2 text-orange"></i>Bulk Order Enquiry</a></li>
                  <li><a class="dropdown-item" href="/custom-size.html"><i class="bi bi-rulers me-2 text-orange"></i>Customised Size Request</a></li>
                  <li><hr class="dropdown-divider"></li>
                  <li><a class="dropdown-item" href="/my-enquiries.html"><i class="bi bi-clock-history me-2 text-navy"></i>My Enquiries Tracker</a></li>
                </ul>
              </li>
              <li class="nav-item"><a class="nav-link ${isActive('/about.html')}" href="/about.html">About</a></li>
              <li class="nav-item"><a class="nav-link ${isActive('/contact.html')}" href="/contact.html">Contact</a></li>
              <li class="nav-item"><a class="nav-link ${isActive('/faq.html')}" href="/faq.html">FAQ</a></li>
            </ul>

            <form class="d-flex svs-nav-search me-lg-2" role="search" id="svsNavSearchForm">
              <div class="input-group input-group-sm">
                <input class="form-control" type="search" id="svsNavSearchInput" placeholder="Search steel & roofing..." aria-label="Search products" />
                <button class="btn btn-orange" type="submit" aria-label="Submit search"><i class="bi bi-search"></i></button>
              </div>
            </form>

            <div class="d-flex align-items-center gap-2 mt-2 mt-lg-0 flex-shrink-0">
              <a href="/compare.html" class="svs-icon-btn flex-shrink-0" title="Compare Products" aria-label="Compare products">
                <i class="bi bi-arrow-left-right"></i>
                <span class="svs-count-badge d-none" id="svsCompareBadge">0</span>
              </a>
              <a href="/wishlist.html" class="svs-icon-btn flex-shrink-0" title="My Wishlist" aria-label="Wishlist">
                <i class="bi bi-heart"></i>
                <span class="svs-count-badge d-none" id="svsWishlistBadge">0</span>
              </a>
              ${
                user
                  ? `
                  <div class="dropdown">
                    <button class="btn btn-sm btn-outline-light dropdown-toggle d-inline-flex align-items-center gap-1 text-nowrap" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                      <i class="bi bi-person-circle"></i>
                      <span class="d-none d-xl-inline">${SVS.escapeHtml(user.name.split(' ')[0])}</span>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end shadow border-0">
                      <li><h6 class="dropdown-header">${SVS.escapeHtml(user.name)}</h6></li>
                      <li><a class="dropdown-item" href="/profile.html"><i class="bi bi-person me-2"></i>My Profile</a></li>
                      <li><a class="dropdown-item" href="/my-enquiries.html"><i class="bi bi-receipt me-2"></i>My Enquiries</a></li>
                      <li><a class="dropdown-item" href="/wishlist.html"><i class="bi bi-heart me-2"></i>Wishlist</a></li>
                      ${user.role === 'admin' ? `<li><a class="dropdown-item text-orange fw-semibold" href="/admin/index.html"><i class="bi bi-speedometer2 me-2"></i>Admin Dashboard</a></li>` : ''}
                      <li><hr class="dropdown-divider"></li>
                      <li><button class="dropdown-item text-danger" id="svsLogoutBtn"><i class="bi bi-box-arrow-right me-2"></i>Logout</button></li>
                    </ul>
                  </div>
                `
                  : `<a href="/login.html" class="btn btn-sm btn-orange d-inline-flex align-items-center gap-1 text-nowrap px-3"><i class="bi bi-person"></i><span>Login</span></a>`
              }
            </div>
          </div>
        </div>
      </nav>
    `;

    const searchForm = document.getElementById('svsNavSearchForm');
    searchForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('svsNavSearchInput').value.trim();
      window.location.href = q ? `/products.html?search=${encodeURIComponent(q)}` : '/products.html';
    });

    document.getElementById('svsLogoutBtn')?.addEventListener('click', async () => {
      try {
        await SVS.api('/api/auth/logout', { method: 'POST' });
        SVS.toast('Logged out successfully.');
        setTimeout(() => (window.location.href = '/index.html'), 400);
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    });
  }

  if (footerMount) {
    footerMount.innerHTML = `
      <footer class="svs-footer pt-5 pb-3 mt-5">
        <div class="container">
          <div class="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
            <div class="col-lg-4">
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="svs-logo-badge">${SVS.escapeHtml(settings.brand_short || 'SVS')}</span>
                <h5 class="mb-0 fw-bold">${SVS.escapeHtml(businessName)}</h5>
              </div>
              <p class="small mb-3">${SVS.escapeHtml(settings.about_summary || 'Supplying quality roofing sheets, steel pipes, TMT bars, structural steel, and accessories across Karur and Tamil Nadu.')}</p>
              <div class="small text-white-50">GSTIN: <span class="text-light">${SVS.escapeHtml(settings.gst_number || 'Available on invoice')}</span></div>
            </div>
            <div class="col-6 col-lg-2">
              <h6 class="fw-bold mb-3">Quick Links</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                <li><a href="/index.html">Home</a></li>
                <li><a href="/products.html">All Products</a></li>
                <li><a href="/compare.html">Compare Products</a></li>
                <li><a href="/about.html">About Us</a></li>
                <li><a href="/faq.html">FAQ</a></li>
                <li><a href="/contact.html">Contact Us</a></li>
              </ul>
            </div>
            <div class="col-6 col-lg-2">
              <h6 class="fw-bold mb-3">Services</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                <li><a href="/request-quote.html">Request Quotation</a></li>
                <li><a href="/bulk-order.html">Bulk Order Enquiry</a></li>
                <li><a href="/custom-size.html">Custom Size Request</a></li>
                <li><a href="/my-enquiries.html">Track Enquiries</a></li>
                <li><a href="/admin/login.html">Admin Portal</a></li>
              </ul>
            </div>
            <div class="col-lg-4">
              <h6 class="fw-bold mb-3">Reach Our Yard</h6>
              <ul class="list-unstyled small d-flex flex-column gap-2">
                <li><i class="bi bi-geo-alt-fill text-orange me-2"></i>${SVS.escapeHtml(address)}</li>
                <li><i class="bi bi-telephone-fill text-orange me-2"></i><a href="tel:+91${cleanPhone1}">${SVS.escapeHtml(phone1)}</a> | <a href="tel:+91${phone2.replace(/\D/g, '')}">${SVS.escapeHtml(phone2)}</a></li>
                <li><i class="bi bi-envelope-fill text-orange me-2"></i><a href="mailto:${SVS.escapeHtml(email)}">${SVS.escapeHtml(email)}</a></li>
                <li><i class="bi bi-clock-fill text-orange me-2"></i>${SVS.escapeHtml(settings.business_hours || 'Mon - Sat: 8:30 AM - 7:30 PM')}</li>
              </ul>
            </div>
          </div>
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-center pt-3 small text-white-50 gap-2">
            <span>&copy; ${new Date().getFullYear()} ${SVS.escapeHtml(businessName)}. All rights reserved.</span>
            <span>Web-Based Steel & Roofing Product Management Portal</span>
          </div>
        </div>
      </footer>

      <!-- Floating Call & WhatsApp CTAs -->
      <div class="svs-floating-cta" aria-label="Quick contact actions">
        <a href="tel:+91${cleanPhone1}" class="svs-fab svs-fab-call" aria-label="Call Now ${SVS.escapeHtml(phone1)}">
          <i class="bi bi-telephone-fill"></i>
          <span>Call Now</span>
        </a>
        <a href="https://wa.me/${waNum}?text=${encodeURIComponent('Hello ' + businessName + ', I would like a quotation for steel and roofing materials.')}"
           target="_blank" rel="noopener noreferrer"
           class="svs-fab svs-fab-whatsapp" aria-label="Chat with us on WhatsApp">
          <i class="bi bi-whatsapp"></i>
          <span>Chat with us</span>
        </a>
      </div>

      <!-- Sticky Compare Tray -->
      <div class="svs-compare-tray" id="svsCompareTray" role="region" aria-label="Product comparison bar">
        <i class="bi bi-arrow-left-right text-orange fs-5"></i>
        <span class="small fw-semibold"><span id="svsTrayCount">0</span> / 3 selected to compare</span>
        <a href="/compare.html" class="btn btn-sm btn-orange rounded-pill px-3">Compare Now</a>
        <button type="button" class="btn btn-sm btn-link text-white-50 p-0 ms-1" id="svsClearCompareBtn" title="Clear comparison" aria-label="Clear comparison">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    `;

    document.getElementById('svsClearCompareBtn')?.addEventListener('click', () => {
      SVS.setCompareIds([]);
      document.querySelectorAll('.js-compare-btn.active').forEach((b) => b.classList.remove('active'));
    });
  }

  function updateBadges() {
    const cmpIds = SVS.getCompareIds();
    const cmpBadge = document.getElementById('svsCompareBadge');
    if (cmpBadge) {
      cmpBadge.textContent = cmpIds.length;
      cmpBadge.classList.toggle('d-none', cmpIds.length === 0);
    }
    const tray = document.getElementById('svsCompareTray');
    const trayCount = document.getElementById('svsTrayCount');
    const hideTray =
      path.includes('compare.html') || path.includes('login.html') || path.includes('register.html');
    if (tray && trayCount) {
      trayCount.textContent = cmpIds.length;
      const shouldShow = cmpIds.length > 0 && !hideTray;
      tray.classList.toggle('show', shouldShow);
      document.body.classList.toggle('has-compare-tray', shouldShow);
    }
  }

  function updateWishBadge(count) {
    const wishBadge = document.getElementById('svsWishlistBadge');
    if (wishBadge) {
      wishBadge.textContent = count;
      wishBadge.classList.toggle('d-none', !count);
    }
  }

  updateBadges();
  updateWishBadge(initialWish.size);

  window.addEventListener('svs:compare-changed', updateBadges);
  window.addEventListener('svs:wishlist-changed', (e) => updateWishBadge(e.detail));
})();
