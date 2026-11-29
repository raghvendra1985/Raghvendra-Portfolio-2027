/* Renders landing-page quotes, pilot metrics, logos, and scorecards from data/site-data.js.
   Public view: status === 'real' only (quotes also need consent.quote).
   Preview: add ?showSample=1 to include status === 'sample' with a SAMPLE badge. */
(function () {
  var data = window.ET_SITE_DATA;
  if (!data) return;

  var params = new URLSearchParams(location.search);
  var flag = (params.get('showSample') || '').toLowerCase();
  var showSample = flag === '1' || flag === 'true' || flag === 'yes';

  function isShown(record) {
    if (!record) return false;
    if (record.status === 'real') return true;
    return showSample && record.status === 'sample';
  }

  function hasQuoteConsent(record) {
    return !!(record && record.quote && String(record.quote).trim() && record.consent && record.consent.quote === true);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function badge(record) {
    return record && record.status === 'sample' ? '<span class="sample-badge">Sample</span>' : '';
  }

  function filledCells(percent) {
    var n = Math.max(0, Math.min(20, Math.round((Number(percent) || 0) / 5)));
    var html = '';
    for (var i = 0; i < 20; i++) html += i < n ? '<i class="filled"></i>' : '<i></i>';
    return html;
  }

  function collectById(lists, test) {
    var seen = {};
    var out = [];
    lists.forEach(function (list) {
      (list || []).forEach(function (item) {
        if (!item || seen[item.id]) return;
        if (!isShown(item)) return;
        if (test && !test(item)) return;
        seen[item.id] = true;
        out.push(item);
      });
    });
    return out;
  }

  function displayName(item) {
    if (item.consent && item.consent.share === false) {
      return item.role || 'Pilot tester';
    }
    var parts = [item.name, item.role, item.company || item.community].filter(Boolean);
    return parts.join(', ');
  }

  if (showSample) {
    var banner = document.createElement('div');
    banner.className = 'sample-preview-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = 'Sample data preview — these records are not shown to visitors. <a href="./">Open the public view</a>';
    document.body.insertBefore(banner, document.body.firstChild);
    document.body.classList.add('is-sample-preview');
  }

  var logoBox = document.querySelector('[data-site="logos"]');
  if (logoBox) {
    var logos = collectById([data.logos], function (item) {
      return !!(item.consent && item.consent.share);
    });
    if (!logos.length) {
      logoBox.innerHTML = '';
      logoBox.hidden = true;
    } else {
      logoBox.hidden = false;
      logoBox.setAttribute('aria-label', showSample ? 'Pilot team (sample preview)' : 'Pilot team');
      logoBox.innerHTML = logos.map(function (logo) {
        var name = escapeHtml(logo.name || 'Pilot team');
        if (logo.src) {
          return '<article class="cast-logo-card">' + badge(logo) + '<img src="' + escapeHtml(logo.src) + '" alt="">' +
            '<p class="cast-role" style="margin:0">' + name + '</p></article>';
        }
        return '<article class="cast-logo-card">' + badge(logo) + '<p class="cast-role" style="margin:0">' + name + '</p></article>';
      }).join('');
    }
  }

  var metricBox = document.querySelector('[data-site="pilot-metrics"]');
  if (metricBox) {
    var metricItems = Object.keys(data.metrics || {}).map(function (key) {
      var item = data.metrics[key] || {};
      if (!item.key) item.key = key;
      return item;
    }).filter(function (item) {
      return isShown(item) && item.value !== null && item.value !== undefined && String(item.value).trim() !== '';
    });
    if (metricItems.length) {
      metricBox.innerHTML = '<h3>Pilot results' + (showSample ? ' <span class="sample-badge">Sample</span>' : '') + '</h3>' +
        '<div class="metric-tiles">' + metricItems.map(function (item) {
          return '<p class="tile"><span class="num">' + escapeHtml(item.value) + '</span>' +
            '<span class="lbl">' + escapeHtml(item.label || item.key) + '</span>' +
            (item.note ? '<span class="src">' + escapeHtml(item.note) + '</span>' : '') +
            '</p>';
        }).join('') + '</div>';
    }
  }

  var scoreBox = document.querySelector('[data-site="scorecard"]');
  if (scoreBox) {
    var cards = (data.scorecards || []).filter(isShown);
    if (cards.length) {
      scoreBox.innerHTML = cards.map(function (card) {
        function col(side) {
          if (!side) return '';
          var count = (side.wins != null && side.total != null) ? '<small>' + escapeHtml(side.wins) + ' of ' + escapeHtml(side.total) + '</small>' : '';
          return '<div><span>' + escapeHtml(side.label || '') + '</span><strong>' + escapeHtml(side.percent) + '%</strong>' +
            '<div class="mini-grid" aria-hidden="true">' + filledCells(side.percent) + '</div>' + count + '</div>';
        }
        var link = card.href ? '<a href="' + escapeHtml(card.href) + '">' + escapeHtml(card.hrefLabel || 'View report') + '</a>' : '';
        return '<p class="eyebrow">' + escapeHtml(card.eyebrow || 'Example') + badge(card) + '</p>' +
          '<h3 id="impact-title">' + escapeHtml(card.title) + '</h3>' +
          '<div class="impact-example" aria-label="' + escapeHtml((card.eyebrow || 'Example') + ' ' + (card.title || '') + ' results') + '">' +
          col(card.baseline) + col(card.followUp) + '</div>' +
          '<div class="impact-footer"><strong>' + escapeHtml(card.delta || '') + '</strong>' + link + '</div>';
      }).join('');
    }
  }

  var quoteBox = document.querySelector('[data-site="testimonials"]');
  if (quoteBox) {
    var quoteSection = quoteBox.closest('#testimonials') || quoteBox.closest('section');
    var quotes = collectById([data.testimonials, data.feedback], hasQuoteConsent);
    if (quotes.length) {
      if (quoteSection) quoteSection.classList.remove('is-quote-empty');
      quoteBox.innerHTML = quotes.map(function (item) {
        return '<figure>' + badge(item) + '<blockquote>' + escapeHtml(item.quote) + '</blockquote>' +
          '<figcaption>' + escapeHtml(displayName(item)) + '</figcaption></figure>';
      }).join('');
    } else if (quoteSection) {
      quoteSection.classList.add('is-quote-empty');
    }
  }
})();
