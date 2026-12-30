/* Blackwater Garden Rooms: navigation, form validation */
(function () {
  // Open the FAQ named by the URL fragment
  function openLinkedFaq() {
    if (!window.location.hash) return;
    var id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); }
    catch (e) { return; }
    var target = document.getElementById(id);
    if (!target) return;
    var details = target.tagName === 'DETAILS' ? target : target.closest('details');
    if (details) {
      details.open = true;
      target.scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('hashchange', openLinkedFaq);
  window.addEventListener('load', openLinkedFaq);
  window.addEventListener('pageshow', openLinkedFaq);
  openLinkedFaq();

  // Mobile navigation drawer
  var toggle = document.querySelector('.nav-toggle');
  var drawer = document.getElementById('mobile-drawer');
  function closeMenu() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  if (toggle && drawer) {
    toggle.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });
  }

  var POSTCODE = /^[A-Z]{1,2}[0-9][0-9A-Z]?\s*[0-9][A-Z]{2}(\s*,?\s*[A-Za-z][A-Za-z\s'-]*)?$/i;

  function digits(v) { return (v.match(/\d/g) || []).length; }

  document.querySelectorAll('form[data-ab-lead]').forEach(function (form) {
    var summary = form.querySelector('.error-summary');
    var email = form.querySelector('input[name="email"]');
    var phone = form.querySelector('input[name="phone"]');
    var postcode = form.querySelector('input[name="postcode"]');
    var touched = false;

    function fieldError(field) {
      var id = field.id + '-error';
      var el = document.getElementById(id);
      if (!el) {
        el = document.createElement('p');
        el.className = 'field-error';
        el.id = id;
        field.insertAdjacentElement('afterend', el);
      }
      return el;
    }

    function labelFor(field) {
      var l = form.querySelector('label[for="' + field.id + '"]');
      return l ? l.textContent.replace(/\s*\(optional[^)]*\)/, '').trim() : field.name;
    }

    function check(field) {
      var v = field.value.trim();
      if (field === email) {
        var p = phone ? phone.value.trim() : '';
        if (!v && !p) return 'Enter an email address or a phone number so the builder can reply.';
        if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter an email address in the format name@example.co.uk.';
        return '';
      }
      if (field === phone) {
        if (v && digits(v) < 10) return 'Enter a phone number with at least 10 digits, or leave it blank and give an email address.';
        if (v && /[^\d\s+()-]/.test(v)) return 'Use digits only in the phone number.';
        return '';
      }
      if (field.required && !v) {
        if (field.name === 'name') return 'Enter your name.';
        if (field.name === 'postcode') return 'Enter your Essex postcode.';
        if (field.name === 'project_type') return 'Choose a project type.';
        return 'Fill in the ' + labelFor(field) + ' field.';
      }
      if (field === postcode && v && !POSTCODE.test(v)) return 'Enter a UK postcode, for example CM1 1AB.';
      return '';
    }

    var fields = Array.prototype.slice.call(form.querySelectorAll('input:not([type="hidden"]), select, textarea')).filter(function (f) {
      return f.name !== 'company_url';
    });

    function show(field, msg) {
      var el = fieldError(field);
      if (msg) {
        el.textContent = msg;
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', el.id);
      } else {
        el.textContent = '';
        field.removeAttribute('aria-invalid');
        var hint = field.parentNode.querySelector('.form-hint');
        if (hint) {
          if (!hint.id) hint.id = field.id + '-hint';
          field.setAttribute('aria-describedby', hint.id);
        } else {
          field.removeAttribute('aria-describedby');
        }
      }
    }

    function validateAll(focusSummary) {
      var errors = [];
      fields.forEach(function (f) {
        var msg = check(f);
        show(f, msg);
        if (msg) errors.push({ field: f, msg: msg });
      });
      if (summary) {
        if (errors.length) {
          summary.hidden = false;
          summary.innerHTML = '<p><strong>Please check ' + (errors.length === 1 ? 'this field' : 'these ' + errors.length + ' fields') + ':</strong></p><ul>' +
            errors.map(function (e, i) { return '<li><a href="#' + e.field.id + '" data-err="' + i + '">' + e.msg + '</a></li>'; }).join('') + '</ul>';
          summary.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', function (ev) {
              ev.preventDefault();
              document.getElementById(a.getAttribute('href').slice(1)).focus();
            });
          });
          if (focusSummary) summary.focus();
        } else {
          summary.hidden = true;
          summary.innerHTML = '';
        }
      }
      return errors;
    }

    // Use our own messages instead of native bubbles.
    form.setAttribute('novalidate', '');

    fields.forEach(function (f) {
      f.addEventListener('blur', function () {
        if (touched) show(f, check(f));
      });
      f.addEventListener('input', function () {
        if (touched && f.getAttribute('aria-invalid') === 'true') validateAll(false);
      });
      f.addEventListener('change', function () {
        if (touched && f.getAttribute('aria-invalid') === 'true') validateAll(false);
      });
    });

    // Runs before ab-leads.js submit handler (capture phase).
    form.addEventListener('submit', function (e) {
      touched = true;
      var errors = validateAll(true);
      if (errors.length) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  });
})();
