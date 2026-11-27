// Cheapest SMM - Dashboard Services Catalog & Search
(function() {
  'use strict';

  var services = (window.CheapestSMMServices || []).filter(function(s) {
    var isInsta = (s.category || '').toLowerCase().includes('instagram') || (s.categoryName || '').toLowerCase().includes('instagram');
    return isInsta && s.status !== 'DISABLED' && !s.disabled && !s.heavyTraffic;
  });
  var currentCategory = 'all';
  var currentSearchQuery = '';
  var currentSort = 'default';

  // Configurable list of services flagged as not working in UI (add service IDs here in future)
  var NOT_WORKING_SERVICE_IDS = [];

  function isServiceNotWorking(svc) {
    if (!svc) return false;
    return Boolean(svc.notWorking || (svc.id && NOT_WORKING_SERVICE_IDS.includes(String(svc.id))));
  }

  function isServiceVerySlow(svc) {
    if (!svc) return false;
    var idStr = String(svc.id || '');
    if (idStr === '3' || idStr === '50') return true;
    var avg = String(svc.average_time || '').toLowerCase();
    var spd = String(svc.speed || '').toLowerCase();
    return avg.includes('very slow') || spd.includes('very slow');
  }

  // DOM Elements
  var searchInput = document.getElementById('svc-search-input');
  var searchClearBtn = document.getElementById('svc-search-clear');
  var categoryPills = document.querySelectorAll('.svc-cat-pill');
  var sortSelect = document.getElementById('svc-sort-select');
  var countBadge = document.getElementById('svc-count-badge');
  var tableBody = document.getElementById('services-table-body');
  var mobileList = document.getElementById('services-mobile-list');
  var emptyState = document.getElementById('svc-empty-state');
  var resetFiltersBtn = document.getElementById('btn-reset-filters');

  // Modal Elements
  var modalOverlay = document.getElementById('svc-modal-overlay');
  var modalCloseBtn = document.getElementById('btn-close-svc-modal');
  var modalTitle = document.getElementById('modal-svc-title');
  var modalId = document.getElementById('modal-svc-id');
  var modalRate = document.getElementById('modal-svc-rate');
  var modalMin = document.getElementById('modal-svc-min');
  var modalMax = document.getElementById('modal-svc-max');
  var modalSpeed = document.getElementById('modal-svc-speed');
  var modalRefill = document.getElementById('modal-svc-refill');
  var modalDesc = document.getElementById('modal-svc-desc');
  var modalOrderBtn = document.getElementById('modal-svc-order-btn');

  function getPlatformBadgeClass(category) {
    switch(category) {
      case 'instagram': return 'cat-badge-insta';
      case 'youtube': return 'cat-badge-yt';
      case 'telegram': return 'cat-badge-tg';
      case 'twitter': return 'cat-badge-tw';
      case 'tiktok': return 'cat-badge-tt';
      case 'facebook': return 'cat-badge-fb';
      case 'spotify': return 'cat-badge-sp';
      case 'discord': return 'cat-badge-dc';
      default: return 'cat-badge-default';
    }
  }

  function formatRate(rate) {
    if (rate < 1) {
      return '₹' + rate.toFixed(1) + ' <span class="rate-unit">/1k</span>';
    }
    return '₹' + rate.toFixed(2) + ' <span class="rate-unit">/1k</span>';
  }

  function getFilteredAndSortedServices() {
    var filtered = services.filter(function(svc) {
      // Exclude disabled or non-Instagram services
      var isInsta = (svc.category || '').toLowerCase().includes('instagram') || (svc.categoryName || '').toLowerCase().includes('instagram');
      if (!isInsta || svc.status === 'DISABLED' || svc.disabled || svc.heavyTraffic) {
        return false;
      }
      // Category filter
      if (currentCategory !== 'all' && svc.category !== currentCategory) {
        return false;
      }
      // Search filter
      if (currentSearchQuery) {
        var q = currentSearchQuery.toLowerCase();
        var matchId = svc.id.toString() === q || ('#' + svc.id) === q;
        var matchName = svc.name.toLowerCase().indexOf(q) !== -1;
        var matchCat = svc.categoryName.toLowerCase().indexOf(q) !== -1;
        var matchDesc = svc.desc ? svc.desc.toLowerCase().indexOf(q) !== -1 : false;
        var matchRefill = svc.refill.toLowerCase().indexOf(q) !== -1;
        return matchId || matchName || matchCat || matchDesc || matchRefill;
      }
      return true;
    });

    // Sorting
    if (currentSort === 'price-low') {
      filtered.sort(function(a, b) { return a.rate - b.rate; });
    } else if (currentSort === 'price-high') {
      filtered.sort(function(a, b) { return b.rate - a.rate; });
    } else if (currentSort === 'min-low') {
      filtered.sort(function(a, b) { return a.min - b.min; });
    } else if (currentSort === 'name-az') {
      filtered.sort(function(a, b) { return a.name.localeCompare(b.name); });
    } else if (currentSort === 'id-asc') {
      filtered.sort(function(a, b) { return a.id - b.id; });
    }

    return filtered;
  }

  function renderServices() {
    var items = getFilteredAndSortedServices();

    if (countBadge) {
      countBadge.textContent = items.length + ' ' + (items.length === 1 ? 'service' : 'services');
    }

    if (searchClearBtn) {
      searchClearBtn.style.display = currentSearchQuery ? 'inline-flex' : 'none';
    }

    if (items.length === 0) {
      if (tableBody) tableBody.innerHTML = '';
      if (mobileList) mobileList.innerHTML = '';
      if (emptyState) emptyState.style.display = 'block';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    // 1. Render Desktop Table Rows
    if (tableBody) {
      var tableHtml = '';
      items.forEach(function(svc) {
        var badgeClass = getPlatformBadgeClass(svc.category);
        var isHeavyTraffic = Boolean(svc.status === 'DISABLED' || svc.disabled || svc.heavyTraffic);
        var rowClass = 'svc-table-row' + (isHeavyTraffic ? ' svc-row-disabled' : '');
        var trafficBadgeHtml = isHeavyTraffic ? '<span class="badge-heavy-traffic">Heavy Traffic</span>' : '';
        var notWorkingBadgeHtml = isServiceNotWorking(svc) ? '<span class="badge-not-working" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Not Working Currently</span>' : '';
        var isVerySlow = isServiceVerySlow(svc);
        var slowBadgeHtml = isVerySlow ? '<span class="badge-very-slow" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Very Slow</span>' : '';

        tableHtml += '<tr class="' + rowClass + '" data-id="' + svc.id + '">';
        tableHtml += '  <td class="svc-col-id"><span class="id-pill">#' + svc.id + '</span></td>';
        tableHtml += '  <td class="svc-col-name">';
        tableHtml += '    <div class="svc-name-title">' + svc.name + '</div>';
        tableHtml += '    <div class="svc-meta-line">';
        tableHtml += '      <span class="cat-badge ' + badgeClass + '">' + svc.categoryIcon + ' ' + svc.categoryName + '</span>';
        if (trafficBadgeHtml) {
          tableHtml += '      ' + trafficBadgeHtml;
        }
        if (notWorkingBadgeHtml) {
          tableHtml += '      ' + notWorkingBadgeHtml;
        }
        if (slowBadgeHtml) {
          tableHtml += '      ' + slowBadgeHtml;
        }
        tableHtml += '      <span class="svc-refill-tag">🛡️ ' + svc.refill + '</span>';
        tableHtml += '    </div>';
        tableHtml += '  </td>';
        tableHtml += '  <td class="svc-col-rate"><span class="price-val">' + formatRate(svc.rate) + '</span></td>';
        tableHtml += '  <td class="svc-col-limits">' + svc.min.toLocaleString('en-IN') + ' / ' + svc.max.toLocaleString('en-IN') + '</td>';
        var speedDisplay = isVerySlow ? '⚠️ Very Slow' : '⚡ ' + svc.speed;
        tableHtml += '  <td class="svc-col-speed"><span class="speed-pill' + (isVerySlow ? ' speed-pill-slow' : '') + '">' + speedDisplay + '</span></td>';
        tableHtml += '  <td class="svc-col-actions">';
        tableHtml += '    <div class="svc-action-btns">';
        tableHtml += '      <button type="button" class="btn btn-details btn-sm" onclick="CheapestSMMCatalog.showDetails(' + svc.id + ')">Details</button>';
        if (isHeavyTraffic) {
          tableHtml += '      <button type="button" class="btn btn-disabled btn-sm btn-order-svc" disabled title="Temporarily unavailable due to heavy traffic">⛔ Paused</button>';
        } else {
          tableHtml += '      <a href="dashboard.html?service=' + svc.id + '&category=' + svc.category + '" class="btn btn-primary btn-sm btn-order-svc">⚡ Order</a>';
        }
        tableHtml += '    </div>';
        tableHtml += '  </td>';
        tableHtml += '</tr>';
      });
      tableBody.innerHTML = tableHtml;
    }

    // 2. Render Mobile Cards
    if (mobileList) {
      var mobileHtml = '';
      items.forEach(function(svc) {
        var badgeClass = getPlatformBadgeClass(svc.category);
        var isHeavyTraffic = Boolean(svc.status === 'DISABLED' || svc.disabled || svc.heavyTraffic);
        var trafficBadgeHtml = isHeavyTraffic ? '<span class="badge-heavy-traffic">Heavy Traffic</span>' : '';
        var notWorkingBadgeHtml = isServiceNotWorking(svc) ? '<span class="badge-not-working" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Not Working Currently</span>' : '';
        var isVerySlow = isServiceVerySlow(svc);
        var slowBadgeHtml = isVerySlow ? '<span class="badge-very-slow" style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Very Slow</span>' : '';

        mobileHtml += '<div class="svc-mobile-card' + (isHeavyTraffic ? ' svc-row-disabled' : '') + '">';
        mobileHtml += '  <div class="svc-card-header">';
        mobileHtml += '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">';
        mobileHtml += '      <span class="id-pill">#' + svc.id + '</span>';
        mobileHtml += '      <span class="cat-badge ' + badgeClass + '">' + svc.categoryIcon + ' ' + svc.categoryName + '</span>';
        if (trafficBadgeHtml) {
          mobileHtml += '    ' + trafficBadgeHtml;
        }
        if (notWorkingBadgeHtml) {
          mobileHtml += '    ' + notWorkingBadgeHtml;
        }
        if (slowBadgeHtml) {
          mobileHtml += '    ' + slowBadgeHtml;
        }
        mobileHtml += '    </div>';
        mobileHtml += '    <div class="mobile-card-price">' + formatRate(svc.rate) + '</div>';
        mobileHtml += '  </div>';
        mobileHtml += '  <div class="svc-card-body">';
        mobileHtml += '    <h3 class="svc-card-title">' + svc.name + '</h3>';
        mobileHtml += '    <div class="svc-card-specs">';
        mobileHtml += '      <div class="spec-item"><span>Min / Max:</span> <strong>' + svc.min.toLocaleString('en-IN') + ' / ' + svc.max.toLocaleString('en-IN') + '</strong></div>';
        mobileHtml += '      <div class="spec-item"><span>Speed:</span> <strong>' + (isVerySlow ? '⚠️ Very Slow' : svc.speed) + '</strong></div>';
        mobileHtml += '      <div class="spec-item"><span>Refill:</span> <strong style="color:#166534;">' + svc.refill + '</strong></div>';
        mobileHtml += '    </div>';
        mobileHtml += '  </div>';
        mobileHtml += '  <div class="svc-card-footer">';
        mobileHtml += '    <button type="button" class="btn btn-details w-half" onclick="CheapestSMMCatalog.showDetails(' + svc.id + ')">View Details</button>';
        if (isHeavyTraffic) {
          mobileHtml += '    <button type="button" class="btn btn-disabled w-half" disabled style="background:#FDEEC9;color:#A8A29E;cursor:not-allowed;">⛔ Paused</button>';
        } else {
          mobileHtml += '    <a href="dashboard.html?service=' + svc.id + '&category=' + svc.category + '" class="btn btn-primary w-half">⚡ Order Now</a>';
        }
        mobileHtml += '  </div>';
        mobileHtml += '</div>';
      });
      mobileList.innerHTML = mobileHtml;
    }
  }

  function showDetails(svcId) {
    var svc = services.find(function(s) { return s.id === svcId; });
    if (!svc) return;

    var isHeavyTraffic = Boolean(svc.status === 'DISABLED' || svc.disabled || svc.heavyTraffic);
    var isVerySlow = isServiceVerySlow(svc);

    if (modalId) {
      var notWorkingModalBadge = isServiceNotWorking(svc) ? ' <span style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Not Working Currently</span>' : '';
      var slowModalBadge = isVerySlow ? ' <span style="display:inline-flex;align-items:center;background:#FEE2E2;color:#DC2626;border:1px solid #FECACA;font-size:0.75rem;padding:2px 8px;border-radius:12px;font-weight:700;margin-left:6px;">⚠️ Very Slow</span>' : '';
      modalId.innerHTML = '#' + svc.id + (isHeavyTraffic ? ' <span class="badge-heavy-traffic" style="margin-left:6px;">Heavy Traffic</span>' : '') + notWorkingModalBadge + slowModalBadge;
    }
    if (modalTitle) modalTitle.textContent = svc.name;
    if (modalRate) modalRate.innerHTML = formatRate(svc.rate);
    if (modalMin) modalMin.textContent = svc.min.toLocaleString('en-IN');
    if (modalMax) modalMax.textContent = svc.max.toLocaleString('en-IN');
    if (modalSpeed) modalSpeed.textContent = isVerySlow ? '⚠️ Very Slow' : svc.speed;
    if (modalRefill) modalRefill.textContent = svc.refill;

    var descText = svc.desc || 'No additional notes. Instant automated processing with refill guarantee.';
    if (isServiceNotWorking(svc)) {
      descText += '\n\n⚠️ Notice: This service is currently not working. Please choose another service for instant processing.';
    }
    if (isHeavyTraffic) {
      descText += ' ⚠️ Notice: This service is temporarily paused due to heavy network server traffic. Placing new orders is momentarily suspended.';
    }
    if (modalDesc) modalDesc.textContent = descText;

    if (modalOrderBtn) {
      if (isHeavyTraffic) {
        modalOrderBtn.classList.add('btn-disabled');
        modalOrderBtn.removeAttribute('href');
        modalOrderBtn.setAttribute('disabled', 'true');
        modalOrderBtn.style.pointerEvents = 'none';
        modalOrderBtn.style.background = '#FDEEC9';
        modalOrderBtn.style.color = '#A8A29E';
        modalOrderBtn.style.borderColor = '#EADFC8';
        modalOrderBtn.textContent = '⛔ Paused (Heavy Traffic)';
      } else {
        modalOrderBtn.classList.remove('btn-disabled');
        modalOrderBtn.href = 'dashboard.html?service=' + svc.id + '&category=' + svc.category;
        modalOrderBtn.removeAttribute('disabled');
        modalOrderBtn.style.pointerEvents = '';
        modalOrderBtn.style.background = '';
        modalOrderBtn.style.color = '';
        modalOrderBtn.style.borderColor = '';
        modalOrderBtn.textContent = '⚡ Order This Service';
      }
    }

    // Track GA4 view_item event
    if (typeof window.trackCheapestSMMEvent === 'function') {
      window.trackCheapestSMMEvent('view_item', {
        items: [{
          item_id: String(svc.id),
          item_name: svc.name,
          item_category: svc.category,
          price: svc.rate
        }]
      });
    }

    if (modalOverlay) {
      modalOverlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeDetails() {
    if (modalOverlay) {
      modalOverlay.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  // Event Listeners
  var searchDebounceTimer = null;
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      currentSearchQuery = this.value.trim();
      renderServices();

      // Debounced GA4 search tracking (600ms)
      if (currentSearchQuery.length >= 3 && typeof window.trackCheapestSMMEvent === 'function') {
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(function() {
          window.trackCheapestSMMEvent('search', { search_term: currentSearchQuery });
        }, 600);
      }
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', function() {
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
      currentSearchQuery = '';
      renderServices();
    });
  }

  categoryPills.forEach(function(pill) {
    pill.addEventListener('click', function() {
      categoryPills.forEach(function(p) { p.classList.remove('active'); });
      this.classList.add('active');
      currentCategory = this.getAttribute('data-cat') || 'all';
      renderServices();

      if (typeof window.trackCheapestSMMEvent === 'function') {
        window.trackCheapestSMMEvent('select_content', {
          content_type: 'service_category',
          item_id: currentCategory
        });
      }
    });
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', function() {
      currentSort = this.value;
      renderServices();
    });
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', function() {
      if (searchInput) searchInput.value = '';
      currentSearchQuery = '';
      currentCategory = 'all';
      currentSort = 'default';
      if (sortSelect) sortSelect.value = 'default';
      categoryPills.forEach(function(p) {
        if (p.getAttribute('data-cat') === 'all') p.classList.add('active');
        else p.classList.remove('active');
      });
      renderServices();
    });
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeDetails);
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', function(e) {
      if (e.target === modalOverlay) closeDetails();
    });
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('open')) {
      closeDetails();
    }
  });

  // Check URL params for category or query on initial load
  try {
    var params = new URLSearchParams(window.location.search);
    var catParam = params.get('category');
    var queryParam = params.get('q');
    if (catParam) {
      currentCategory = catParam;
      categoryPills.forEach(function(p) {
        if (p.getAttribute('data-cat') === catParam) p.classList.add('active');
        else p.classList.remove('active');
      });
    }
    if (queryParam) {
      currentSearchQuery = queryParam;
      if (searchInput) searchInput.value = queryParam;
    }
  } catch(e) {}

  // Expose global catalog helpers
  window.CheapestSMMCatalog = {
    showDetails: showDetails,
    closeDetails: closeDetails,
    render: renderServices
  };

  // Listen for live services sync from backend
  window.addEventListener('servicesLoaded', function(e) {
    services = (e.detail || []).filter(function(s) {
      var isInsta = (s.category || '').toLowerCase().includes('instagram') || (s.categoryName || '').toLowerCase().includes('instagram');
      return isInsta && s.status !== 'DISABLED' && !s.disabled && !s.heavyTraffic;
    });
    renderServices();
  });

  // Initial render
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderServices);
  } else {
    renderServices();
  }
})();
