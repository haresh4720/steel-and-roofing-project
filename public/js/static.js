document.addEventListener('DOMContentLoaded', async () => {
  const settings = await SVS.getSettings();

  const aboutSummary = document.getElementById('aboutSummaryText');
  if (aboutSummary && settings.about_summary) {
    aboutSummary.textContent = settings.about_summary;
  }

  const addr = document.getElementById('contactAddress');
  if (addr && settings.address) addr.textContent = settings.address;

  const phones = document.getElementById('contactPhones');
  if (phones) {
    phones.textContent = [settings.phone_primary, settings.phone_secondary].filter(Boolean).join(' | ');
  }

  const hours = document.getElementById('contactHours');
  if (hours && settings.business_hours) hours.textContent = settings.business_hours;

  const email = document.getElementById('contactEmail');
  if (email && settings.email) email.textContent = settings.email;

  const mapFrame = document.getElementById('contactMapFrame');
  if (mapFrame && settings.map_embed_url) mapFrame.src = settings.map_embed_url;

  // Service feedback submission
  const fbForm = document.getElementById('serviceFeedbackForm');
  if (fbForm) {
    fbForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = await SVS.getCurrentUser();
      if (!user) {
        SVS.toast('Please log in to submit your review.', 'warning');
        setTimeout(() => (window.location.href = '/login.html?next=/contact.html#feedbackSection'), 650);
        return;
      }
      try {
        const res = await SVS.api('/api/feedback', {
          method: 'POST',
          body: {
            feedback_type: 'service',
            rating: Number(document.getElementById('srvRating').value),
            comment: document.getElementById('srvComment').value.trim(),
          },
        });
        SVS.toast(res.message);
        fbForm.reset();
      } catch (err) {
        SVS.toast(err.message, 'danger');
      }
    });
  }
});
