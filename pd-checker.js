
/* Permitted development checker. Uses only the Class E rules set out on this site. No network calls. */
(function () {
  var forms = document.querySelectorAll('form[data-pd-checker]');
  if (!forms.length) return;

  function val(form, name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : 'unsure';
  }
  function num(form, name) {
    var el = form.querySelector('[name="' + name + '"]');
    if (!el || el.value.trim() === '') return null;
    var n = parseFloat(el.value);
    return isNaN(n) ? null : n;
  }

  function assess(form) {
    var fails = [];
    var checks = [];
    var property = val(form, 'property');
    var listed = val(form, 'listed');
    var position = val(form, 'position');
    var designated = val(form, 'designated');
    var dedham = val(form, 'dedham');
    var boundary = val(form, 'boundary');
    var roof = val(form, 'roof');
    var coverage = val(form, 'coverage');
    var sleeping = val(form, 'sleeping');
    var height = num(form, 'height');
    var eaves = num(form, 'eaves');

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
      if (eaves === null) checks.push('Enter the eaves height. Eaves must be no higher than 2.5m.');
      else if (eaves > 2.5) fails.push('Eaves must be no higher than 2.5m. You entered ' + eaves + 'm.');
    } else {
      checks.push('Check how far the garden room would be from the nearest boundary. Within 2m, the overall height limit is 2.5m.');
      if (height !== null && height > 4) fails.push('The maximum overall height under Class E is 4m. You entered ' + height + 'm.');
    }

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

  function render(form, r) {
    var out = form.parentNode.querySelector('[data-pd-result]');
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
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      render(form, assess(form));
    });
  });
})();
