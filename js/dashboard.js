// Cheapest SMM - Dashboard & Order Management JS
(function() {
  'use strict';

  var API_BASE = 'https://quicksmm-api.tivitji.workers.dev';
  if (!document.getElementById('order-category') && !document.getElementById('orders-tbody')) { return; }
  var servicesByPlatform = {};
  var allServices = [];

  var selectedService = null;
  var catSelect = document.getElementById('order-category');
  var svcSelect = document.getElementById('order-service');
  var qtyInput = document.getElementById('order-quantity');
  var costDisplay = document.getElementById('order-cost');
  var qtyRange = document.getElementById('quantity-range');
  var commentsGroup = document.getElementById('order-comments-group');
  var commentsInput = document.getElementById('order-comments');
  var commentsCount = document.getElementById('order-comments-count');

  function isServiceDisabled(svc) {
    if (!svc) return false;
    return Boolean(svc.status === 'DISABLED' || svc.disabled || svc.heavyTraffic);
  }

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

  function populateServicesForCategory(cat, preselectedSvcId) {
    if (!svcSelect) return;
    svcSelect.innerHTML = '<option value="">Select service</option>';
    selectedService = null;
    if (costDisplay) costDisplay.textContent = 'Rs.0.00';
    if (!cat || !servicesByPlatform[cat]) return;

    var targetIdStr = preselectedSvcId ? String(preselectedSvcId).replace(/^#/, '').trim() : null;
    var targetIndex = -1;
    var firstActiveIndex = -1;

    servicesByPlatform[cat].forEach(function(svc) {
      if (svc.disabled || isServiceDisabled(svc) || svc.status === 'DISABLED') return;
      var opt = document.createElement('option');
      opt.value = svc.id;
      var rateLabel = 'Rs.' + parseFloat(svc.rate).toFixed(2) + '/1k';
      var notWorkingTag = isServiceNotWorking(svc) ? ' [⚠️ Not Working Currently]' : '';
      var slowTag = isServiceVerySlow(svc) ? ' [⚠️ Very Slow]' : '';
      // Clearly display Service ID in dropdown options (#ID - Service Name — Rate)
      opt.textContent = '#' + svc.id + ' - ' + svc.name + notWorkingTag + slowTag + ' — ' + rateLabel;
      opt.setAttribute('data-min', svc.min);
      opt.setAttribute('data-max', svc.max);
      opt.setAttribute('data-rate', svc.rate);
      opt.setAttribute('data-type', svc.type || '');
      svcSelect.appendChild(opt);

      var currIndex = svcSelect.options.length - 1;
      if (firstActiveIndex === -1) firstActiveIndex = currIndex;
      if (targetIdStr && String(svc.id).replace(/^#/, '').trim() === targetIdStr) {
        targetIndex = currIndex;
      }
    });

    var selectIdx = targetIndex !== -1 ? targetIndex : (firstActiveIndex !== -1 ? firstActiveIndex : 0);
    svcSelect.selectedIndex = selectIdx;
    svcSelect.dispatchEvent(new Event('change'));
  }

  function applyUrlPreselection() {
    try {
      var urlParams = new URLSearchParams(window.location.search);
      var targetSvcId = urlParams.get('service') || urlParams.get('service_id');
      var targetCat = urlParams.get('category');
      var targetSvcName = urlParams.get('service_name');

      // Filter out invalid string values
      if (targetSvcId === 'undefined' || targetSvcId === 'null') targetSvcId = null;
      if (targetCat === 'undefined' || targetCat === 'null') targetCat = null;
      if (targetSvcName === 'undefined' || targetSvcName === 'null') targetSvcName = null;

      // Ensure link input is NOT filled per user requirement
      var linkInputEl = document.getElementById('order-link');
      if (linkInputEl) linkInputEl.value = '';

      var found = null;
      var foundCat = null;

      // 1. Search by exact service ID across categories
      if (targetSvcId) {
        var cleanId = String(targetSvcId).replace(/^#/, '').trim();
        for (var c in servicesByPlatform) {
          var match = servicesByPlatform[c].find(function(s) {
            return String(s.id).trim() === cleanId || String(s.id).replace(/^#/, '').trim() === cleanId;
          });
          if (match) {
            found = match;
            foundCat = c;
            break;
          }
        }
      }

      // 2. Search by service name if not found by ID
      if (!found && targetSvcName) {
        var cleanTargetName = targetSvcName.toLowerCase().replace(/^#\d+\s*-\s*/, '').trim();
        for (var c in servicesByPlatform) {
          var match = servicesByPlatform[c].find(function(s) {
            var sName = (s.name || '').toLowerCase().trim();
            return sName === cleanTargetName || sName.includes(cleanTargetName) || cleanTargetName.includes(sName);
          });
          if (match) {
            found = match;
            foundCat = c;
            break;
          }
        }
      }

      // 3. Fallback search by category name if specified
      if (!found && targetCat) {
        for (var c in servicesByPlatform) {
          if (c.toLowerCase() === targetCat.toLowerCase()) {
            foundCat = c;
            break;
          }
        }
      }

      if (found && foundCat) {
        if (catSelect) {
          catSelect.value = foundCat;
        }
        populateServicesForCategory(foundCat, found.id);

        var formCard = document.getElementById('order-form-card') || document.getElementById('order-form');
        if (formCard) {
          formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (linkInputEl) {
          linkInputEl.focus();
        }
        return;
      }

      if (foundCat && catSelect) {
        catSelect.value = foundCat;
        populateServicesForCategory(foundCat, null);
        return;
      }

      var categories = Object.keys(servicesByPlatform);
      if (categories.length > 0 && catSelect && !catSelect.value) {
        catSelect.value = categories[0];
        populateServicesForCategory(categories[0], null);
      }
    } catch(e) {
      console.warn('applyUrlPreselection error:', e);
    }
  }

  // Load real services dynamically from secure backend
  async function loadServicesFromBackend() {
    try {
      var res = await fetch(API_BASE + '/api/services');
      if (res.ok) {
        var data = await res.json();
        if (data.success && Array.isArray(data.services) && data.services.length > 0) {
          allServices = data.services.filter(function(s) {
            var isInsta = (s.category || '').toLowerCase().includes('instagram') || (s.name || '').toLowerCase().includes('instagram');
            return isInsta && s.status !== 'DISABLED' && !s.disabled && !isServiceDisabled(s);
          });
          servicesByPlatform = {};

          allServices.forEach(function(s) {
            var cat = s.category || 'Instagram';
            if (!servicesByPlatform[cat]) {
              servicesByPlatform[cat] = [];
            }
            servicesByPlatform[cat].push(s);
          });

          // Populate category dropdown dynamically
          if (catSelect) {
            catSelect.innerHTML = '<option value="">Select Category / Service</option>';
            var categories = Object.keys(servicesByPlatform);
            categories.forEach(function(cat) {
              var opt = document.createElement('option');
              opt.value = cat;
              opt.textContent = cat;
              catSelect.appendChild(opt);
            });

            applyUrlPreselection();
          }
        }
      }
    } catch (e) {
      console.warn('Failed to fetch services:', e);
    }
  }

  // Populate services dropdown when category changes
  if (catSelect) {
    catSelect.addEventListener('change', function() {
      populateServicesForCategory(catSelect.value, null);
    });
  }

  // Update quantity min/max and cost calculation
  if (svcSelect) {
    svcSelect.addEventListener('change', function() {
      var opt = svcSelect.options[svcSelect.selectedIndex];
      if (!opt || !opt.value || opt.disabled || opt.getAttribute('data-disabled') === 'true') {
        selectedService = null;
        if (qtyRange) qtyRange.textContent = 'Min: — | Max: —';
        costDisplay.textContent = 'Rs.0.00';
        var svcDetailsBoxReset = document.getElementById('service-details-box');
        if (svcDetailsBoxReset) svcDetailsBoxReset.style.display = 'none';
        if (commentsGroup) commentsGroup.style.display = 'none';
        if (qtyInput) {
          qtyInput.readOnly = false;
          qtyInput.style.backgroundColor = '';
          qtyInput.style.cursor = '';
        }
        if (opt && opt.disabled) {
          var errEl = document.getElementById('order-error');
          if (errEl) {
            errEl.innerHTML = '⚠️ <strong>This service is temporarily paused due to heavy traffic.</strong> Please select an alternate service.';
            errEl.classList.remove('hidden');
          }
        }
        return;
      }
      var errEl = document.getElementById('order-error');
      if (errEl && !errEl.classList.contains('hidden')) {
        errEl.classList.add('hidden');
      }

      var sType = opt.getAttribute('data-type') || '';
      var sName = opt.textContent.split(' — ')[0];
      var isCustom = (sType === 'Custom Comments') || /custom comment/i.test(sName);

      selectedService = {
        id: opt.value,
        name: sName,
        min: parseInt(opt.getAttribute('data-min')),
        max: parseInt(opt.getAttribute('data-max')),
        rate: parseFloat(opt.getAttribute('data-rate')),
        type: sType,
        isCustomComments: isCustom
      };
      if (qtyRange) {
        qtyRange.textContent = 'Min: ' + selectedService.min.toLocaleString('en-IN') + ' | Max: ' + selectedService.max.toLocaleString('en-IN');
      }

      var svcDetailsBox = document.getElementById('service-details-box');
      var avgTimeWrap = document.getElementById('service-avg-time-wrap');
      var avgTimeVal = document.getElementById('service-avg-time');
      var descWrap = document.getElementById('service-desc-wrap');
      var descVal = document.getElementById('service-description');

      var fullSvc = allServices.find(function(s) { return String(s.id) === String(opt.value); });
      var notWorkingBadge = document.getElementById('service-not-working-badge');
      var isNotWorking = isServiceNotWorking(fullSvc);
      if (notWorkingBadge) {
        notWorkingBadge.style.display = isNotWorking ? 'block' : 'none';
      }

      var slowBadge = document.getElementById('service-very-slow-badge');
      var isVerySlow = isServiceVerySlow(fullSvc);
      if (slowBadge) {
        slowBadge.style.display = isVerySlow ? 'block' : 'none';
      }

      if (fullSvc && svcDetailsBox) {
        var hasTime = Boolean(fullSvc.average_time && fullSvc.average_time.trim());
        var hasDesc = Boolean(fullSvc.description && fullSvc.description.trim());

        if (hasTime || hasDesc || isNotWorking || isVerySlow) {
          svcDetailsBox.style.display = 'block';
          if (avgTimeWrap && avgTimeVal) {
            avgTimeWrap.style.display = 'flex';
            avgTimeVal.textContent = isVerySlow ? '⚠️ Very Slow' : (hasTime ? fullSvc.average_time : 'Instant start');
            avgTimeVal.style.color = isVerySlow ? '#DC2626' : '#0284C7';
          }
          if (descWrap && descVal) {
            if (hasDesc || isNotWorking) {
              descWrap.style.display = 'block';
              descVal.textContent = isNotWorking
                ? (fullSvc.description ? fullSvc.description + '\n\n⚠️ Notice: This service is not working currently. Please choose another service.' : '⚠️ Notice: This service is not working currently. Please choose another service.')
                : fullSvc.description;
            } else {
              descWrap.style.display = 'none';
            }
          }
        } else {
          svcDetailsBox.style.display = 'none';
        }
      } else if (svcDetailsBox) {
        svcDetailsBox.style.display = 'none';
      }

      if (commentsGroup) {
        if (isCustom) {
          commentsGroup.style.display = 'block';
          if (qtyInput) {
            qtyInput.readOnly = true;
            qtyInput.style.backgroundColor = '#FDEEC9';
            qtyInput.style.cursor = 'not-allowed';
            qtyInput.placeholder = 'Count from comments';
          }
          updateCustomCommentsCount();
        } else {
          commentsGroup.style.display = 'none';
          if (qtyInput) {
            qtyInput.readOnly = false;
            qtyInput.style.backgroundColor = '';
            qtyInput.style.cursor = '';
            qtyInput.placeholder = '1000';
          }
          calcCost();
        }
      } else {
        calcCost();
      }
    });
  }

  function updateCustomCommentsCount() {
    if (!selectedService || !selectedService.isCustomComments) return;
    var lines = (commentsInput ? commentsInput.value : '').split('\n').map(function(l) { return l.trim(); }).filter(Boolean);
    var count = lines.length;
    if (qtyInput) {
      qtyInput.value = count > 0 ? count : '';
    }
    if (commentsCount) {
      commentsCount.textContent = count + ' comments' + (selectedService ? ' (Min ' + selectedService.min + ' - Max ' + selectedService.max + ')' : '');
    }
    calcCost();
  }

  if (commentsInput) {
    commentsInput.addEventListener('input', updateCustomCommentsCount);
  }

  function calcCost() {
    if (!selectedService || !qtyInput) return;
    var qty = parseInt(qtyInput.value) || 0;
    if (qty > 0 && selectedService.rate) {
      var cost = (qty / 1000) * selectedService.rate;
      costDisplay.textContent = 'Rs.' + (cost < 1 ? cost.toFixed(3) : cost.toFixed(2));
    } else {
      costDisplay.textContent = 'Rs.0.00';
    }
  }

  if (qtyInput) {
    qtyInput.addEventListener('input', calcCost);
  }

  var API_BASE = 'https://quicksmm-api.tivitji.workers.dev';

  function getAuthToken() {
    return localStorage.getItem('cheapest-smm_auth_token') || null;
  }

  function renderRecentOrders(orders) {
    var tbody = document.getElementById('orders-tbody');
    if (!tbody) return;
    if (!orders || orders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:28px;color:#A8A29E;font-size:0.875rem;">No orders yet. Place your first order above!</td></tr>';
      return;
    }

    var html = '';
    orders.slice(0, 5).forEach(function(o) {
      var statusBadge = '';
      var s = (o.status || '').toUpperCase();
      if (s === 'COMPLETED') {
        statusBadge = '<span class="badge-status completed">&#10003; Completed</span>';
      } else if (s === 'PROCESSING') {
        statusBadge = '<span class="badge-status processing"><span class="status-pulse-dot" style="background:#166534;width:7px;height:7px;display:inline-block;"></span> Processing</span>';
      } else if (s === 'IN_PROGRESS') {
        statusBadge = '<span class="badge-status in-progress">&#9654; In Progress</span>';
      } else if (s === 'CANCELLED') {
        statusBadge = '<span class="badge-status cancelled">&#10007; Cancelled</span>';
      } else if (s === 'REFUNDED') {
        statusBadge = '<span class="badge-status refunded">&#8630; Refunded</span>';
      } else if (s === 'PARTIAL') {
        statusBadge = '<span class="badge-status partial">&#9681; Partial</span>';
      } else {
        statusBadge = '<span class="badge-status pending">' + (o.status || 'Pending') + '</span>';
      }

      var linkClean = (o.link || '');
      var linkShort = linkClean.length > 25 ? linkClean.substring(0, 25) + '...' : linkClean;
      var chargeNum = parseFloat(o.charge || 0);

      html += '<tr>' +
        '<td style="font-weight:700;color:#166534;">#' + o.id + '</td>' +
        '<td style="font-weight:600;">' + (o.service_name || ('Service #' + o.service_id)) + '</td>' +
        '<td><a href="' + linkClean + '" target="_blank" rel="noopener" style="color:#166534;font-size:0.8rem;text-decoration:underline;">' + linkShort + '</a></td>' +
        '<td style="font-weight:600;">' + parseInt(o.quantity || 0, 10).toLocaleString('en-IN') + '</td>' +
        '<td style="font-weight:700;color:#1C1917;">Rs.' + (chargeNum < 1 ? chargeNum.toFixed(4) : chargeNum.toFixed(2)) + '</td>' +
        '<td>' + (o.start_count || 0) + '</td>' +
        '<td>' + (o.remains !== undefined ? o.remains : o.quantity) + '</td>' +
        '<td>' + statusBadge + '</td>' +
      '</tr>';
    });
    tbody.innerHTML = html;
  }

  // Live synchronization of wallet balance, metrics, and recent orders from backend
  async function syncDashboardData(force) {
    var token = getAuthToken();
    if (!token) return;

    // 1. Instant Cached Render
    var cachedUser = window.CheapestSMMCache ? window.CheapestSMMCache.getAny('cheapest-smm_user_profile') : null;
    if (cachedUser) {
      var balStr = 'Rs.' + parseFloat(cachedUser.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      var balBadge = document.getElementById('balance-badge');
      var dashBal = document.getElementById('dash-balance');
      var mobBal = document.getElementById('mobile-menu-balance');
      if (balBadge) balBadge.textContent = 'Balance: ' + balStr;
      if (dashBal) dashBal.textContent = balStr;
      if (mobBal) mobBal.textContent = balStr;

      var totalOrdersEl = document.getElementById('dash-orders');
      var completedOrdersEl = document.getElementById('dash-completed');
      var procOrdersEl = document.getElementById('dash-processing');
      if (totalOrdersEl && cachedUser.total_orders !== undefined) totalOrdersEl.textContent = cachedUser.total_orders;
      if (completedOrdersEl && cachedUser.completed_orders !== undefined) completedOrdersEl.textContent = cachedUser.completed_orders;
      if (procOrdersEl && cachedUser.active_orders !== undefined) procOrdersEl.textContent = cachedUser.active_orders;
    }

    var cachedOrders = window.CheapestSMMCache ? window.CheapestSMMCache.getAny('cheapest-smm_orders_history') : null;
    if (cachedOrders && Array.isArray(cachedOrders)) {
      renderRecentOrders(cachedOrders);
    }

    // 2. Skip network fetch if caches are fresh (< 120s)
    var isUserFresh = !force && window.CheapestSMMCache && window.CheapestSMMCache.isFresh('cheapest-smm_user_profile', 120000);
    var isOrdersFresh = !force && window.CheapestSMMCache && window.CheapestSMMCache.isFresh('cheapest-smm_orders_history', 120000);

    // Fetch user profile if needed
    if (!isUserFresh) {
      try {
        var meRes = await fetch(API_BASE + '/api/auth/me', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        if (meRes.ok) {
          var meData = await meRes.json();
          if (meData.success && meData.user) {
            if (window.CheapestSMMCache) window.CheapestSMMCache.set('cheapest-smm_user_profile', meData.user);
            var balStr = 'Rs.' + parseFloat(meData.user.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            var balBadge = document.getElementById('balance-badge');
            var dashBal = document.getElementById('dash-balance');
            var mobBal = document.getElementById('mobile-menu-balance');
            if (balBadge) balBadge.textContent = 'Balance: ' + balStr;
            if (dashBal) dashBal.textContent = balStr;
            if (mobBal) mobBal.textContent = balStr;

            var totalOrdersEl = document.getElementById('dash-orders');
            var completedOrdersEl = document.getElementById('dash-completed');
            var procOrdersEl = document.getElementById('dash-processing');
            if (totalOrdersEl) totalOrdersEl.textContent = meData.user.total_orders || 0;
            if (completedOrdersEl) completedOrdersEl.textContent = meData.user.completed_orders || 0;
            if (procOrdersEl) procOrdersEl.textContent = meData.user.active_orders || 0;
          }
        }
      } catch (_) {}
    }

    // Fetch recent orders if needed
    if (!isOrdersFresh && document.getElementById('orders-tbody')) {
      try {
        var ordRes = await fetch(API_BASE + '/api/orders/history', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        if (ordRes.ok) {
          var ordData = await ordRes.json();
          if (ordData.success && Array.isArray(ordData.orders)) {
            if (window.CheapestSMMCache) window.CheapestSMMCache.set('cheapest-smm_orders_history', ordData.orders);
            renderRecentOrders(ordData.orders);
          }
        }
      } catch (_) {}
    }
  }

  // Handle Order Submit
  var orderForm = document.getElementById('order-form');
  if (orderForm) {
    orderForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var errEl = document.getElementById('order-error');
      var sucEl = document.getElementById('order-success');
      errEl.classList.add('hidden');
      sucEl.style.display = 'none';

      if (!selectedService || selectedService.disabled || isServiceDisabled(selectedService)) {
        errEl.textContent = 'This service is temporarily paused due to heavy traffic. Please select another active service.';
        errEl.classList.remove('hidden');
        return;
      }
      var link = document.getElementById('order-link').value.trim();
      var qty = parseInt(qtyInput.value);

      if (!link) {
        errEl.textContent = 'Please enter your target profile or post URL.';
        errEl.classList.remove('hidden');
        return;
      }

      var commentsPayload = null;
      if (selectedService.isCustomComments) {
        var lines = (commentsInput ? commentsInput.value : '').split('\n').map(function(l) { return l.trim(); }).filter(Boolean);
        if (lines.length === 0) {
          errEl.textContent = 'Please enter your custom comments (one per line).';
          errEl.classList.remove('hidden');
          return;
        }
        if (lines.length < selectedService.min || lines.length > selectedService.max) {
          errEl.textContent = 'Custom comments count (' + lines.length + ') must be between ' + selectedService.min.toLocaleString('en-IN') + ' and ' + selectedService.max.toLocaleString('en-IN') + '.';
          errEl.classList.remove('hidden');
          return;
        }
        commentsPayload = lines.join('\n');
        qty = lines.length;
      } else {
        if (!qty || qty < selectedService.min || qty > selectedService.max) {
          errEl.textContent = 'Quantity must be between ' + selectedService.min.toLocaleString('en-IN') + ' and ' + selectedService.max.toLocaleString('en-IN');
          errEl.classList.remove('hidden');
          return;
        }
      }

      var btn = document.getElementById('order-submit');
      btn.textContent = 'Placing Order...';
      btn.disabled = true;

      var token = getAuthToken();

      if (!token) {
        btn.textContent = 'Place Order';
        btn.disabled = false;
        errEl.innerHTML = 'Please <a href="login.html" style="color:#DC2626;font-weight:700;text-decoration:underline;">log in</a> to place your order.';
        errEl.classList.remove('hidden');
        return;
      }

      var orderBody = {
        service_id: selectedService.id,
        link: link,
        quantity: qty
      };
      if (commentsPayload) {
        orderBody.comments = commentsPayload;
      }

      fetch(API_BASE + '/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify(orderBody)
      })
      .then(function(res) {
        return res.json().then(function(data) { return { status: res.status, ok: res.ok, data: data }; });
      })
      .then(function(result) {
        btn.textContent = 'Place Order';
        btn.disabled = false;

        if (!result.ok || !result.data.success) {
          var errText = result.data.error || 'Failed to place order.';
          var lower = errText.toLowerCase();
          if (lower.includes('active order') || lower.includes('order being completed')) {
            errText = 'You have active order with this link. Please wait until order being completed.';
          } else if (lower.includes('provider') || lower.includes('upstream') || (lower.includes('balance') && !lower.includes('wallet') && !lower.includes('insufficient'))) {
            errText = 'High demand detected for this service right now. Please try again in 5 minutes. Your wallet balance has been refunded in full.';
          }
          errEl.textContent = errText;
          errEl.classList.remove('hidden');
          // Invalidate user cache and refresh live balance so user immediately sees refunded wallet
          if (window.CheapestSMMCache) {
            window.CheapestSMMCache.invalidate('cheapest-smm_user_profile');
          }
          syncDashboardData(true);
          return;
        }

        var orderId = result.data.orderId;
        var charge = parseFloat(result.data.charge || 0);

        // Track GA4 E-Commerce Purchase Event
        if (typeof window.gtag === 'function' && selectedService) {
          try {
            window.gtag('event', 'purchase', {
              transaction_id: String(orderId),
              value: charge,
              currency: 'INR',
              items: [{
                item_id: String(selectedService.id),
                item_name: selectedService.name || ('Service #' + selectedService.id),
                item_category: (catSelect && catSelect.value) ? catSelect.value : 'SMM Service',
                price: charge,
                quantity: qty || 1
              }]
            });
          } catch (_) {}
        }

        sucEl.innerHTML = '&#10003; <strong>Order #' + orderId + ' Placed Successfully!</strong> Charged Rs.' + charge.toFixed(2) + '. <a href="orders.html" style="color:#065F46;font-weight:700;text-decoration:underline;margin-left:8px;">Track in My Orders &rarr;</a>';
        sucEl.style.display = 'block';

        orderForm.reset();
        selectedService = null;
        costDisplay.textContent = 'Rs.0.00';
        if (qtyRange) qtyRange.textContent = 'Min: — | Max: —';
        if (commentsInput) commentsInput.value = '';
        if (commentsCount) commentsCount.textContent = '0 comments';
        if (commentsGroup) commentsGroup.style.display = 'none';
        if (qtyInput) {
          qtyInput.readOnly = false;
          qtyInput.style.backgroundColor = '';
          qtyInput.style.cursor = '';
          qtyInput.placeholder = '1000';
        }

        // Invalidate caches and refresh balance & table immediately
        if (window.CheapestSMMCache) {
          window.CheapestSMMCache.invalidate('cheapest-smm_orders_history');
          window.CheapestSMMCache.invalidate('cheapest-smm_user_profile');
        }
        syncDashboardData(true);
      })
      .catch(function(err) {
        btn.textContent = 'Place Order';
        btn.disabled = false;
        errEl.textContent = 'Unable to reach servers. Please check your connection and try again in a moment.';
        errEl.classList.remove('hidden');
      });
    });
  }

  // Initial render
  loadServicesFromBackend();
  syncDashboardData();
  setInterval(function() { if (!document.hidden) syncDashboardData(); }, 120000);
})();
