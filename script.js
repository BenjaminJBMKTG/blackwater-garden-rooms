/* Blackwater Garden Rooms: Navigation, reveal, and contact-method validation */
(function () {
  document.documentElement.classList.add('js-ready');

  // Mobile navigation drawer
  var toggle = document.querySelector('.nav-toggle');
  var drawer = document.getElementById('mobile-drawer');
  if (toggle && drawer) {
    toggle.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        drawer.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  // Require at least one of email or phone on lead forms
  document.querySelectorAll('form[data-ab-lead]').forEach(function (form) {
    var email = form.querySelector('input[name="email"]');
    var phone = form.querySelector('input[name="phone"]');
    if (!email || !phone) return;

    function syncContactValidity() {
      var hasEmail = email.value.trim().length > 0;
      var hasPhone = phone.value.trim().length > 0;
      if (!hasEmail && !hasPhone) {
        email.setCustomValidity('Please enter an email address or a phone number so a partner builder can reply.');
      } else {
        email.setCustomValidity('');
      }
    }

    email.addEventListener('input', syncContactValidity);
    phone.addEventListener('input', syncContactValidity);
    syncContactValidity();
  });

  // Progressive scroll reveal
  var revealEls = document.querySelectorAll('[data-animate]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -16px 0px' }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }
})();
