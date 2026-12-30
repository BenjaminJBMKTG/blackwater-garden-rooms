/* Essex planning restrictions lookup.
   Postcode to coordinates: Postcodes.io.
   Constraints: planning.data.gov.uk, Open Government Licence.
   No tracking. */
(function (root) {
  var ESSEX_DISTRICTS = [
    'Basildon', 'Braintree', 'Brentwood', 'Castle Point', 'Chelmsford', 'Colchester',
    'Epping Forest', 'Harlow', 'Maldon', 'Rochford', 'Tendring', 'Uttlesford',
    'Southend-on-Sea', 'Thurrock'
  ];
  var DATASETS = [
    'conservation-area',
    'article-4-direction-area',
    'area-of-outstanding-natural-beauty',
    'green-belt',
    'flood-risk-zone'
  ];
  var NEARBY_METRES = 100;
  var TIMEOUT_MS = 12000;

  var SOURCES = {
    'conservation-area': {
      label: 'Conservation area',
      dataset: 'Conservation area',
      url: 'https://www.planning.data.gov.uk/dataset/conservation-area'
    },
    'article-4-direction-area': {
      label: 'Article 4 direction area',
      dataset: 'Article 4 direction area',
      url: 'https://www.planning.data.gov.uk/dataset/article-4-direction-area'
    },
    'area-of-outstanding-natural-beauty': {
      label: 'National Landscape (Area of Outstanding Natural Beauty)',
      dataset: 'Area of outstanding natural beauty',
      url: 'https://www.planning.data.gov.uk/dataset/area-of-outstanding-natural-beauty'
    },
    'green-belt': {
      label: 'Green Belt',
      dataset: 'Green belt',
      url: 'https://www.planning.data.gov.uk/dataset/green-belt'
    },
    'flood-risk-zone': {
      label: 'Flood risk zone',
      dataset: 'Flood risk zone',
      url: 'https://www.planning.data.gov.uk/dataset/flood-risk-zone'
    },
    'listed-building': {
      label: 'Listed building',
      dataset: 'Listed building',
      url: 'https://www.planning.data.gov.uk/dataset/listed-building'
    }
  };

  function normalisePostcode(value) {
    return String(value || '').toUpperCase().replace(/\s+/g, '');
  }

  function formatPostcode(value) {
    var pc = normalisePostcode(value);
    if (pc.length < 5) return pc;
    return pc.slice(0, -3) + ' ' + pc.slice(-3);
  }

  function isValidPostcode(value) {
    return /^[A-Z]{1,2}[0-9][0-9A-Z]?[0-9][A-Z]{2}$/.test(normalisePostcode(value));
  }

  function isEssex(result) {
    if (!result) return false;
    if (result.country && result.country !== 'England') return false;
    if (result.admin_county === 'Essex') return true;
    return ESSEX_DISTRICTS.indexOf(result.admin_district) !== -1;
  }

  function datasetQuery(names) {
    return names.map(function (name) { return 'dataset=' + encodeURIComponent(name); }).join('&');
  }

  function pointUrl(lon, lat) {
    return 'https://www.planning.data.gov.uk/entity.json?longitude=' + encodeURIComponent(lon) +
      '&latitude=' + encodeURIComponent(lat) + '&' + datasetQuery(DATASETS) + '&limit=100';
  }

  function nearbyBox(lon, lat, metres) {
    var dLat = metres / 111320;
    var cos = Math.cos(lat * Math.PI / 180);
    var dLon = metres / (111320 * (Math.abs(cos) < 0.01 ? 0.01 : cos));
    var w = lon - dLon, e = lon + dLon, s = lat - dLat, n = lat + dLat;
    return 'POLYGON((' + w + ' ' + s + ',' + e + ' ' + s + ',' + e + ' ' + n + ',' + w + ' ' + n + ',' + w + ' ' + s + '))';
  }

  function nearbyUrl(lon, lat, datasets) {
    return 'https://www.planning.data.gov.uk/entity.json?geometry=' + encodeURIComponent(nearbyBox(lon, lat, NEARBY_METRES)) +
      '&geometry_relation=intersects&' + datasetQuery(datasets) + '&limit=50';
  }

  function entityName(entity) {
    var name = (entity.name || '').trim();
    if (entity.dataset === 'flood-risk-zone') {
      var level = entity['flood-risk-level'];
      return level ? 'Flood Zone ' + level : 'Flood risk zone';
    }
    if (!name || name.toLowerCase() === 'no data') return SOURCES[entity.dataset] ? SOURCES[entity.dataset].label : entity.dataset;
    return name;
  }

  function summarise(atPoint, nearby) {
    var groups = {};
    function add(entity, where) {
      if (!entity || !SOURCES[entity.dataset]) return;
      var key = entity.dataset;
      if (!groups[key]) groups[key] = { dataset: key, atPoint: [], nearby: [] };
      var name = entityName(entity);
      var bucket = where === 'nearby' ? groups[key].nearby : groups[key].atPoint;
      if (bucket.indexOf(name) === -1) bucket.push(name);
    }
    (atPoint || []).forEach(function (e) { add(e, 'at'); });
    (nearby || []).forEach(function (e) {
      if (!e || e.dataset === 'listed-building') {
        add(e, 'nearby');
        return;
      }
      var name = entityName(e);
      if (groups[e.dataset] && groups[e.dataset].atPoint.indexOf(name) !== -1) return;
      add(e, 'nearby');
    });
    return DATASETS.concat(['listed-building']).map(function (key) { return groups[key]; }).filter(Boolean);
  }

  function guidance(groups) {
    var notes = [];
    var flags = { conservation: false, article4: false, national: false, listedNearby: false, greenBelt: false, flood: false };
    groups.forEach(function (g) {
      var hit = g.atPoint.length || g.nearby.length;
      if (!hit) return;
      if (g.dataset === 'conservation-area') {
        flags.conservation = true;
        notes.push('A conservation area is recorded ' + (g.atPoint.length ? 'at this postcode point' : 'within about 100 metres of this postcode point') + '. In a conservation area, an outbuilding at the side of the house needs planning permission, and an Article 4 direction can remove permitted development rights. Check with your council.');
      }
      if (g.dataset === 'article-4-direction-area') {
        flags.article4 = true;
        notes.push('An Article 4 direction area is recorded ' + (g.atPoint.length ? 'at this postcode point' : 'within about 100 metres of this postcode point') + '. An Article 4 direction can remove permitted development rights, so check with your council before relying on Class E.');
      }
      if (g.dataset === 'area-of-outstanding-natural-beauty') {
        flags.national = true;
        notes.push('A National Landscape is recorded ' + (g.atPoint.length ? 'at this postcode point' : 'within about 100 metres of this postcode point') + '. On this designated land, an outbuilding at the side of the house needs planning permission. More than 20 metres from the house, permitted development is limited to 10 square metres.');
      }
      if (g.dataset === 'green-belt') {
        flags.greenBelt = true;
        notes.push('Green Belt is recorded ' + (g.atPoint.length ? 'at this postcode point' : 'within about 100 metres of this postcode point') + '. Being in the Green Belt does not automatically remove Class E permitted development rights for an existing house. If the garden room needs planning permission, the council will consider Green Belt openness.');
      }
      if (g.dataset === 'flood-risk-zone') {
        flags.flood = true;
        var levels = g.atPoint.concat(g.nearby).join(', ');
        notes.push(levels + (g.atPoint.length ? ' is recorded at this postcode point.' : ' is recorded within about 100 metres of this postcode point.') + ' A flood zone does not automatically remove Class E rights. If planning permission is needed, check with the council.');
      }
      if (g.dataset === 'listed-building') {
        flags.listedNearby = true;
        notes.push('One or more listed buildings are recorded within about 100 metres of this postcode point. That does not show whether your own building is listed or stands in the grounds of a listed building. Any outbuilding in the curtilage of a listed building needs planning permission.');
      }
    });
    return { flags: flags, notes: notes };
  }

  function emptyMessage() {
    return 'No records were found in the national datasets for this postcode point. These datasets are incomplete, and a postcode is only an approximate point. A missing record does not mean the plot is unrestricted. Check with your council.';
  }

  var api = {
    ESSEX_DISTRICTS: ESSEX_DISTRICTS,
    SOURCES: SOURCES,
    NEARBY_METRES: NEARBY_METRES,
    normalisePostcode: normalisePostcode,
    formatPostcode: formatPostcode,
    isValidPostcode: isValidPostcode,
    isEssex: isEssex,
    pointUrl: pointUrl,
    nearbyUrl: nearbyUrl,
    nearbyBox: nearbyBox,
    summarise: summarise,
    guidance: guidance,
    emptyMessage: emptyMessage,
    TIMEOUT_MS: TIMEOUT_MS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BGRRestrictions = api;

  if (typeof document === 'undefined') return;
  var form = document.querySelector('form[data-restrictions-lookup]');
  if (!form) return;
  var result = document.querySelector('[data-restrictions-result]');
  var input = form.querySelector('[name="postcode"]');

  function setResult(html) {
    result.innerHTML = html;
  }

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function fetchJson(url, signal) {
    return fetch(url, { signal: signal, headers: { Accept: 'application/json' } }).then(function (res) {
      return res.json().then(function (body) {
        return { ok: res.ok, status: res.status, body: body };
      }, function () {
        return { ok: false, status: res.status, body: null };
      });
    });
  }

  function withTimeout(promiseFactory) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
    return promiseFactory(controller ? controller.signal : undefined).then(function (value) {
      clearTimeout(timer);
      return value;
    }, function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  function renderGroups(groups) {
    if (!groups.length) return '<p>' + esc(emptyMessage()) + '</p>';
    var html = '<ul class="restriction-list">';
    groups.forEach(function (g) {
      var src = SOURCES[g.dataset];
      var where = [];
      function shortList(items) {
        if (items.length <= 6) return items.join('; ');
        return items.slice(0, 6).join('; ') + '; and ' + (items.length - 6) + ' more';
      }
      if (g.atPoint.length) where.push('At the postcode point: ' + shortList(g.atPoint));
      if (g.nearby.length) where.push('Within about 100 metres: ' + shortList(g.nearby));
      html += '<li><strong>' + esc(src.label) + '.</strong> ' + esc(where.join('. ')) +
        '. Source: <a href="' + src.url + '" rel="noopener noreferrer">' + esc(src.dataset) + '</a>, planning.data.gov.uk.</li>';
    });
    html += '</ul>';
    return html;
  }

  function applyChecker(flags) {
    var checker = document.querySelector('form[data-pd-checker]');
    if (!checker) return;
    checker.setAttribute('data-lookup-conservation', flags.conservation ? 'yes' : 'no');
    checker.setAttribute('data-lookup-article4', flags.article4 ? 'yes' : 'no');
    checker.setAttribute('data-lookup-national', flags.national ? 'yes' : 'no');
    checker.setAttribute('data-lookup-listed', flags.listedNearby ? 'yes' : 'no');
    if (flags.conservation || flags.national) {
      var value = flags.national && !flags.conservation ? 'national' : 'conservation';
      if (flags.conservation && flags.national) value = 'conservation';
      var current = checker.querySelector('input[name="designated"]:checked');
      if (!current || current.value === 'unsure' || current.value === 'no') {
        var radio = checker.querySelector('input[name="designated"][value="' + value + '"]');
        if (radio) {
          radio.checked = true;
          radio.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    }
    checker.dispatchEvent(new CustomEvent('bgr-lookup', { bubbles: true }));
    var note = document.querySelector('[data-lookup-note]');
    if (note) {
      note.hidden = false;
      note.textContent = 'The permitted development checker below uses this lookup. A conservation area, National Landscape or Article 4 record means the checker will not treat the answers as likely permitted development without a council check.';
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var raw = input.value;
    if (!String(raw || '').trim()) {
      setResult('<p>Enter an Essex postcode.</p>');
      input.focus();
      return;
    }
    if (!isValidPostcode(raw)) {
      setResult('<p>Enter a full UK postcode, for example CM1 1NF.</p>');
      input.focus();
      return;
    }
    var pc = formatPostcode(raw);
    setResult('<p>Looking up ' + esc(pc) + '.</p>');
    withTimeout(function (signal) {
      return fetchJson('https://api.postcodes.io/postcodes/' + encodeURIComponent(pc), signal);
    }).then(function (res) {
      if (res.status === 404) {
        setResult('<p>That postcode was not found. Check the postcode and try again.</p>');
        return null;
      }
      if (!res.ok || !res.body || !res.body.result) {
        setResult('<p>The postcode lookup did not respond properly. Try again later, or check with your council.</p>');
        return null;
      }
      var place = res.body.result;
      if (!isEssex(place)) {
        setResult('<p>' + esc(place.postcode || pc) + ' is not in Essex. This lookup only covers Essex, including Southend-on-Sea and Thurrock.</p>');
        return null;
      }
      var lon = place.longitude;
      var lat = place.latitude;
      return withTimeout(function (signal) {
        return Promise.all([
          fetchJson(pointUrl(lon, lat), signal),
          fetchJson(nearbyUrl(lon, lat, DATASETS.concat(['listed-building'])), signal)
        ]);
      }).then(function (pair) {
        var point = pair[0];
        var near = pair[1];
        if (!point.ok || !near.ok || !point.body || !near.body) {
          setResult('<p>The planning data service did not respond properly. Try again later, and check with your council.</p>');
          return;
        }
        var groups = summarise(point.body.entities || [], near.body.entities || []);
        var guide = guidance(groups);
        var district = place.admin_district || 'your council';
        var html = '<p><strong>' + esc(place.postcode) + '</strong>, ' + esc(district) + '.</p>';
        html += renderGroups(groups);
        if (guide.notes.length) {
          html += '<ul>' + guide.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
        }
        html += '<p>A postcode point is approximate, and the national datasets are incomplete. Check the result with <a href="https://www.gov.uk/find-local-council" rel="noopener noreferrer">your council</a> before relying on it. This is general information, not a planning decision.</p>';
        setResult(html);
        applyChecker(guide.flags);
      });
    }).catch(function (err) {
      var timedOut = err && (err.name === 'AbortError' || err.name === 'TimeoutError');
      setResult('<p>' + (timedOut ? 'The lookup timed out.' : 'The lookup could not be completed.') + ' Try again later, and check with your council.</p>');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
