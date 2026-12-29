document.addEventListener('DOMContentLoaded', async () => {
  const nextUrl = new URLSearchParams(window.location.search).get('next') || '/index.html';

  // ---- Login Page ----
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('loginError');
      const btn = document.getElementById('loginBtn');
      errBox.classList.add('d-none');
      btn.disabled = true;
      try {
        const res = await SVS.api('/api/auth/login', {
          method: 'POST',
          body: {
            email: document.getElementById('loginEmail').value.trim(),
            password: document.getElementById('loginPassword').value,
          },
        });
        SVS.toast(res.message);
        const target = nextUrl.startsWith('/') ? nextUrl : '/index.html';
        setTimeout(() => (window.location.href = target), 450);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('d-none');
        btn.disabled = false;
      }
    });
  }

  // ---- Register Page ----
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('registerError');
      const btn = document.getElementById('registerBtn');
      errBox.classList.add('d-none');

      const password = document.getElementById('regPassword').value;
      const confirm = document.getElementById('regConfirm').value;
      if (password !== confirm) {
        errBox.textContent = 'Passwords do not match.';
        errBox.classList.remove('d-none');
        return;
      }

      btn.disabled = true;
      try {
        const res = await SVS.api('/api/auth/register', {
          method: 'POST',
          body: {
            name: document.getElementById('regName').value.trim(),
            phone: document.getElementById('regPhone').value.trim(),
            email: document.getElementById('regEmail').value.trim(),
            company_name: document.getElementById('regCompany').value.trim(),
            address: document.getElementById('regAddress').value.trim(),
            password,
          },
        });
        SVS.toast(res.message);
        setTimeout(() => (window.location.href = '/profile.html'), 500);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('d-none');
        btn.disabled = false;
      }
    });
  }

  // ---- Profile Page ----
  const profileForm = document.getElementById('profileForm');
  if (profileForm) {
    try {
      const data = await SVS.api('/api/auth/me');
      const u = data.user;
      document.getElementById('profileInitials').textContent = u.name.slice(0, 2).toUpperCase();
      document.getElementById('profileDisplayName').textContent = u.name;
      document.getElementById('profileDisplayEmail').textContent = u.email;
      document.getElementById('statEnquiries').textContent = data.stats?.enquiryCount || 0;
      document.getElementById('statWishlist').textContent = data.stats?.wishlistCount || 0;

      document.getElementById('profName').value = u.name;
      document.getElementById('profPhone').value = u.phone;
      document.getElementById('profCompany').value = u.company_name || '';
      document.getElementById('profEmail').value = u.email;
      document.getElementById('profAddress').value = u.address || '';
    } catch {
      window.location.href = '/login.html?next=/profile.html';
      return;
    }

    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('saveProfileBtn');
      btn.disabled = true;
      try {
        const res = await SVS.api('/api/auth/profile', {
          method: 'PUT',
          body: {
            name: document.getElementById('profName').value.trim(),
            phone: document.getElementById('profPhone').value.trim(),
            company_name: document.getElementById('profCompany').value.trim(),
            address: document.getElementById('profAddress').value.trim(),
            current_password: document.getElementById('profCurrPass').value,
            new_password: document.getElementById('profNewPass').value,
          },
        });
        SVS.toast(res.message);
        document.getElementById('profileDisplayName').textContent = res.user.name;
        document.getElementById('profCurrPass').value = '';
        document.getElementById('profNewPass').value = '';
      } catch (err) {
        SVS.toast(err.message, 'danger');
      } finally {
        btn.disabled = false;
      }
    });
  }
});
