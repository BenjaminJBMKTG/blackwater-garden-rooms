/* Permitted development checker. Uses only the Class E rules set out on this site. No network calls. */
(function () {
  var radios = ['property', 'listed', 'position', 'designated', 'dedham', 'boundary', 'roof', 'coverage', 'sleeping'];

  function assessData(data) {
    var fails = [];
    var checks = [];
    var property = data.property;
    var listed = data.listed;
    var position = data.position;
    var designated = data.designated;
    var dedham = data.dedham;
    var boundary = data.boundary;
    var roof = data.roof;
    var coverage = data.coverage;
    var sleeping = data.sleeping;

    var dimensionErrors = {};
    var height = dimension(data.height, 'overall height', 'height');
    var eaves = dimension(data.eaves, 'eaves height', 'eaves');

    function dimension(raw, label, name) {
      if (name === 'height' ? data.heightBad : data.eavesBad) {
        dimensionErrors[name] = 'Enter the ' + label + ' as a number greater than 0, in metres.';
        return null;
      }
      var text = raw === null || raw === undefined ? '' : String(raw).trim();
      if (text === '') return null;
      if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
        dimensionErrors[name] = 'Enter the ' + label + ' as a number greater than 0, in metres.';
        return null;
      }
      var n = Number(text);
      if (!isFinite(n) || n <= 0) {
        dimensionErrors[name] = 'Enter the ' + label + ' as a number greater than 0, in metres.';
        return null;
      }
      return n;
    }

    if (dimensionErrors.height || dimensionErrors.eaves) {
      return { errors: dimensionErrors, answer: '', lead: '', fails: [], checks: [] };
    }

    if (property === 'flat') fails.push('Class E permitted development for outbuildings applies to houses, not flats or maisonettes.');
    else if (property === 'unsure') checks.push('Check that the property is a house. Flats and maisonettes do not have these permitted development rights.');

    if (listed === 'yes') fails.push('Any outbuilding in the grounds of a listed building needs planning permission.');
    else if (listed === 'unsure') checks.push('Check whether the house is listed or stands in the grounds of a listed building.');

    if (position === 'front') fails.push('An outbuilding forward of a wall forming the principal elevation needs planning permission.');
    else if (position === 'unsure') checks.push('Check where the garden room would sit. Nothing can go forward of the principal elevation.');

    if (designated === 'conservation' || designated === 'national') {
      if (position === 'side') fails.push('On designated land, which includes conservation areas and National Landscapes, an outbuilding at the side of the house needs planning permission.');
      else if (position === 'unsure') checks.push('On designated land, an outbuilding at the side of the house needs planning permission, so the position matters.');
      if (designated === 'conservation') checks.push('In a conservation area, check whether an Article 4 Direction has removed permitted development rights.');
    } else if (designated === 'unsure') {
      checks.push('Check whether the property is in a conservation area or the Dedham Vale National Landscape.');
    }

    if (designated === 'national') {
      if (dedham === 'yes') fails.push('In the Dedham Vale National Landscape, an outbuilding more than 20m from the house is limited to 10 square metres under permitted development.');
      else if (dedham === 'na') checks.push('In the Dedham Vale National Landscape, check whether it would be more than 20m from the house and larger than 10 square metres.');
    }

    if (boundary === 'yes') {
      if (height === null) checks.push('Within 2m of a boundary the overall height must be no more than 2.5m. Enter the overall height.');
      else if (height > 2.5) fails.push('Within 2m of a boundary the overall height must be no more than 2.5m. You entered ' + height + 'm.');
    } else if (boundary === 'no') {
      if (height === null) checks.push('Enter the overall height.');
      else if (roof === 'dual') {
        if (height > 4) fails.push('More than 2m from a boundary, a dual-pitched roof can be up to 4m high. You entered ' + height + 'm.');
      } else if (roof === 'other') {
        if (height > 3) fails.push('More than 2m from a boundary, a flat, monopitch or other roof can be up to 3m high. You entered ' + height + 'm.');
      } else if (height > 4) {
        fails.push('More than 2m from a boundary, the maximum overall height is 4m, even with a dual-pitched roof. You entered ' + height + 'm.');
      } else if (height > 3) {
        checks.push('More than 2m from a boundary, the limit is 4m with a dual-pitched roof and 3m for any other roof. Check the roof type.');
      }
    } else {
      checks.push('Check how far the garden room would be from the nearest boundary. Within 2m, the overall height limit is 2.5m.');
      if (height !== null && height > 4) fails.push('The maximum overall height under Class E is 4m. You entered ' + height + 'm.');
    }

    if (eaves !== null && eaves > 2.5) fails.push('Eaves must be no higher than 2.5m. You entered ' + eaves + 'm.');
    else if (eaves === null && boundary !== 'yes') checks.push('Enter the eaves height. Eaves must be no higher than 2.5m.');

    if (eaves !== null && height !== null && eaves > height) checks.push('The eaves height cannot be greater than the overall height. Check both dimensions.');

    if (data.lookupArticle4 === 'yes') checks.push('The postcode lookup found an Article 4 direction area at or near this postcode. An Article 4 direction can remove permitted development rights, so check with your council.');
    if (data.lookupConservation === 'yes' && designated !== 'conservation') checks.push('The postcode lookup found a conservation area at or near this postcode. Check the conservation area rules with your council.');
    if (data.lookupNational === 'yes' && designated !== 'national') checks.push('The postcode lookup found a National Landscape at or near this postcode. Check the designated-land rules with your council.');
    if (data.lookupListed === 'yes' && listed !== 'yes') checks.push('The postcode lookup found listed buildings near this postcode. That does not show whether your own building is listed. Check before relying on permitted development.');

    if (coverage === 'yes') fails.push('Outbuildings and extensions together must cover no more than half the land around the original house.');
    else if (coverage === 'unsure') checks.push('Check that outbuildings and extensions together would cover no more than half the land around the original house.');

    if (sleeping === 'yes') fails.push('Class E covers buildings incidental to the house. Separate self-contained living accommodation, or sleeping accommodation, is excluded.');
    else if (sleeping === 'unsure') checks.push('Check the use. The building must be incidental to the house, not sleeping accommodation.');

    var answer, lead;
    if (fails.length) {
      answer = 'Likely needs planning permission';
      lead = 'One or more answers fall outside the Class E limits:';
    } else if (checks.length) {
      answer = 'Check with your council';
      lead = 'Some answers need checking before you can tell:';
    } else {
      answer = 'Likely permitted development';
      lead = 'Your answers are within the Class E limits covered here. Also check that it is single storey, and that any raised platform is no more than 0.3m high.';
    }
    return { answer: answer, lead: lead, fails: fails, checks: checks };
  }

  function defaults(data) {
    var d = {};
    radios.forEach(function (name) {
      d[name] = data[name] || (name === 'dedham' ? 'na' : 'unsure');
    });
    d.height = data.height;
    d.eaves = data.eaves;
    d.heightBad = data.heightBad;
    d.eavesBad = data.eavesBad;
    d.lookupArticle4 = data.lookupArticle4;
    d.lookupConservation = data.lookupConservation;
    d.lookupNational = data.lookupNational;
    d.lookupListed = data.lookupListed;
    return d;
  }
  function assessDataSafe(data) { return assessData(defaults(data)); }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { assess: assessDataSafe };
  }
  if (typeof document === 'undefined') return;

  var forms = document.querySelectorAll('form[data-pd-checker]');
  if (!forms.length) return;

  function assess(form) {
    var d = {};
    radios.forEach(function (name) {
      var el = form.querySelector('input[name="' + name + '"]:checked');
      if (el) d[name] = el.value;
    });
    ['height', 'eaves'].forEach(function (name) {
      var el = form.querySelector('[name="' + name + '"]');
      d[name] = el ? el.value : '';
      d[name + 'Bad'] = !!(el && el.validity && el.validity.badInput);
    });
    d.lookupArticle4 = form.getAttribute('data-lookup-article4') || '';
    d.lookupConservation = form.getAttribute('data-lookup-conservation') || '';
    d.lookupNational = form.getAttribute('data-lookup-national') || '';
    d.lookupListed = form.getAttribute('data-lookup-listed') || '';
    return assessDataSafe(d);
  }

  function val(form, name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : 'unsure';
  }

  function errorEl(field) {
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

  function showErrors(form, errors, focus) {
    var first = null;
    ['height', 'eaves'].forEach(function (name) {
      var field = form.querySelector('[name="' + name + '"]');
      if (!field) return;
      var msg = errors && errors[name] ? errors[name] : '';
      var el = errorEl(field);
      el.textContent = msg;
      if (msg) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', el.id);
        if (!first) first = field;
      } else {
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');
      }
    });
    if (first && focus) first.focus();
  }

  function render(form, r) {
    var out = form.parentNode.querySelector('[data-pd-result]');
    if (r.errors) {
      out.innerHTML = '';
      showErrors(form, r.errors, true);
      return;
    }
    showErrors(form, null, false);
    var html = '<p class="checker-answer"><strong>' + r.answer + '</strong></p><p>' + r.lead + '</p>';
    var items = r.fails.concat(r.checks);
    if (items.length) {
      html += '<ul>' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
    }
    html += '<p class="checker-note">This is a guide, not a legal decision. Planning conditions or an Article 4 Direction can remove permitted development rights, so check with your council if you are unsure.</p>';
    out.innerHTML = html;
    out.focus();
  }

  forms.forEach(function (form) {
    var out = form.parentNode.querySelector('[data-pd-result]');
    var dedham = form.querySelector('[data-dedham-question]');
    var mobile = window.matchMedia('(max-width: 760px)');

    function syncDedham(userChanged) {
      if (!dedham) return;
      var relevant = val(form, 'designated') === 'national';
      var hide = mobile.matches && !relevant;
      if (!relevant && userChanged) {
        dedham.querySelectorAll('input').forEach(function (el) { el.checked = el.defaultChecked; });
      }
      dedham.hidden = hide;
      dedham.disabled = hide;
    }

    function clearResult() {
      out.innerHTML = '';
    }

    function changed(e) {
      clearResult();
      var isDesignated = e && e.target && e.target.name === 'designated';
      syncDedham(isDesignated);
      var hasErrors = form.querySelector('[aria-invalid="true"]');
      if (hasErrors) {
        var r = assess(form);
        showErrors(form, r.errors || null, false);
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      render(form, assess(form));
    });
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
    form.addEventListener('bgr-lookup', function () {
      clearResult();
    });
    form.addEventListener('reset', function () {
      setTimeout(function () {
        clearResult();
        showErrors(form, null, false);
        syncDedham(false);
      }, 0);
    });
    function onViewport() { syncDedham(false); }
    if (mobile.addEventListener) mobile.addEventListener('change', onViewport);
    else if (mobile.addListener) mobile.addListener(onViewport);
    window.addEventListener('pageshow', function () {
      clearResult();
      syncDedham(false);
    });
    syncDedham(false);
  });
})();
