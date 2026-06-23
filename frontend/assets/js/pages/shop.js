(function () {
  'use strict';

  /* ── State ──────────────────────────────────────────────── */
  var state = {
    page: 1,
    limit: 12,
    tag: '',
    brand: '',
    sort: '-createdAt',
    keyword: '',
    maxPrice: 2000000,
    gridCols: 3,
    totalProducts: 0,
    activeWeather: null
  };

  var searchTimer = null;
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Constants ──────────────────────────────────────────── */
  var WEATHER_LABELS = {
    rain: '☂️ Đồ mưa', sunny: '☀️ Nắng nóng', cold: '❄️ Mùa lạnh',
    windy: '💨 Gió', all: '🌀 Thường ngày'
  };
  var TAG_ICONS = { rain: '☂️', sunny: '☀️', cold: '❄️', windy: '💨', all: '🌀' };
  var ACCENT_MAP = {
    rain: 'accent-rain',
    sunny: 'accent-sunny',
    cold: 'accent-cold',
    '': 'accent-default',
    all: 'accent-default',
    windy: 'accent-default'
  };
  var FILTER_MODE_LABELS = {
    '': '🛍️ Tất cả sản phẩm',
    rain: '☂️ Rain Mode',
    sunny: '☀️ Sunny Mode',
    cold: '❄️ Cold Mode',
    windy: '💨 Wind Mode',
    all: '🌀 Thường ngày'
  };
  var SHIPPING_FREE_THRESHOLD = 500000;
  var SHIPPING_FEE = 30000;

  /* ── URL param init ─────────────────────────────────────── */
  var urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('tag'))  state.tag  = urlParams.get('tag');
  if (urlParams.get('brand')) state.brand = urlParams.get('brand');
  if (urlParams.get('sort')) state.sort = urlParams.get('sort');
  if (urlParams.get('keyword')) state.keyword = urlParams.get('keyword');

  /* ── DOM refs ───────────────────────────────────────────── */
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return document.querySelectorAll(sel); };

  /* ── Init ───────────────────────────────────────────────── */
  function init() {
    // Apply accent from URL tag
    applyAccent(state.tag);

    // Override default toast for premium Phase 5 silent add-to-cart style (Bug 5)
    if (window.WS) {
      var originalToast = window.WS.toast;
      window.WS.toast = function (msg, type) {
        if (type === 'error' || type === 'info' || type === 'warning') {
          if (originalToast) originalToast(msg, type);
          return;
        }
        var old = document.querySelector('.shop-toast');
        if (old) old.remove();
        var oldDefault = document.getElementById('ws-toast');
        if (oldDefault) oldDefault.remove();

        var toast = document.createElement('div');
        toast.className = 'shop-toast';
        
        // Extract product name from helpers.js notification string
        var cleanName = msg.replace(/^Đã thêm\s+/, '').replace(/\s+vào giỏ hàng\s*🛒$/, '').replace(/^"|"$/g, '');
        toast.innerHTML = '<span class="toast-icon">✓</span>' +
                          '<span class="toast-text">Đã thêm <strong>' + esc(cleanName) + '</strong> vào giỏ hàng</span>';
        
        document.body.appendChild(toast);

        setTimeout(function() {
          toast.style.opacity = '0';
          toast.style.transform = 'translateX(110%)';
          toast.style.transition = 'all 0.3s ease';
          setTimeout(function() {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
          }, 300);
        }, 2500);
      };
    }

    // Sync sidebar active chip
    syncFilterChips(state.tag);
    syncBrandChips(state.brand);

    // Sync sort selects
    if ($('#sidebarSort')) $('#sidebarSort').value = state.sort;
    if ($('#mobileSort'))  $('#mobileSort').value  = state.sort;

    // Sync search inputs with state.keyword
    if (state.keyword) {
      if ($('#sidebarSearch')) $('#sidebarSearch').value = state.keyword;
      if ($('#mobileSearch'))  $('#mobileSearch').value  = state.keyword;
    }

    bindFilterEvents();
    bindMiniCart();
    bindBottomSheet();
    bindGridToggle();
    bindPriceRange();
    bindSearchInputs();

    // Update filter status bar
    updateFilterStatusBar();

    // Load dynamic weather context and products
    loadWeatherContext();

    // Fetch active flash sales first, then render marketing sections
    WS.getActiveFlashSales()
      .then(function(res) {
        state.activeSales = (res && res.success) ? res.sales : [];
        renderFlashSaleBanners();
        renderMarketingSections();
      })
      .catch(function() {
        state.activeSales = [];
        renderMarketingSections();
      });

    // Listen for city changes from navbar search
    function onCitySelected(e) {
      loadWeatherContext();
    }
    document.addEventListener('citySelected', onCitySelected);
    window.addEventListener('citySelected', onCitySelected);

    // Listen for cart updates (from helpers.js)
    window.addEventListener('cartUpdated', renderMiniCartItems);
    document.addEventListener('cartUpdated', renderMiniCartItems);
  }


  /* ═══════════════════════════════════════════════════════════
     WEATHER CONTEXT BANNER (PHASE 3A)
     ═══════════════════════════════════════════════════════════ */

  function loadWeatherContext() {
    var city = WS.getLastCity();
    if (!city) {
      loadProducts();
      return;
    }

    WS.getCurrentWeather({ city: city })
      .then(function (res) {
        if (res && res.success && res.weather) {
          state.activeWeather = res.weather;
          renderWeatherContext(res.weather);
        }
        loadProducts();
      })
      .catch(function (err) {
        console.error('[shop.js] loadWeatherContext error:', err);
        loadProducts();
      });
  }

  function renderWeatherContext(w) {
    var banner = $('#weatherContextBanner');
    if (!banner) return;

    var id = w.weatherId || 800;
    var uv = w.uvi || 0;
    var wind = w.windSpeed || 0;
    var temp = w.temp || 25;

    var tag = 'all';
    if (id >= 200 && id < 600) tag = 'rain';
    else if (id >= 600 && id < 700) tag = 'cold';
    else if (temp <= 18) tag = 'cold';
    else if (id === 800 || uv >= 6 || temp >= 32) tag = 'sunny';
    else if (wind > 25) tag = 'windy';

    var messages = {
      sunny: 'Hôm nay trời nắng nóng và UV cao. Các sản phẩm dưới đây được đề xuất để bảo vệ da và giảm mất nước.',
      rain: 'Hôm nay có khả năng mưa. Các sản phẩm chống nước và chống ẩm được ưu tiên hiển thị.',
      cold: 'Thời tiết lạnh. Nên ưu tiên các sản phẩm giữ nhiệt và bảo vệ cơ thể.',
      windy: 'Trời gió mạnh ngoài trời. Các sản phẩm chắn gió và bảo vệ mắt được khuyến nghị.',
      all: 'Thời tiết ôn hòa hôm nay. Hãy lựa chọn các trang phục và phụ kiện thích hợp.'
    };

    var text = messages[tag] || messages.all;

    banner.innerHTML = 
      '<div class="weather-banner-content">' +
        '<span class="wbc-icon">' + (tag === 'sunny' ? '☀️' : tag === 'rain' ? '🌧️' : tag === 'cold' ? '❄️' : tag === 'windy' ? '💨' : '🌤️') + '</span>' +
        '<span class="wbc-text">' + esc(text) + '</span>' +
      '</div>';
    
    banner.style.display = 'block';

    // Highlight weather mode if filter tag isn't explicitly set by user
    if (!state.tag) {
      applyAccent(tag);
    }
  }

  /* ═══════════════════════════════════════════════════════════
     WEATHER ACCENT SYSTEM
     ═══════════════════════════════════════════════════════════ */

  function applyAccent(tag) {
    var body = document.body;
    body.classList.remove('accent-rain', 'accent-sunny', 'accent-cold', 'accent-default');
    var cls = ACCENT_MAP[tag] || 'accent-default';
    body.classList.add(cls);
  }

  function syncFilterChips(tag) {
    $$('#weatherFilterList .weather-filter-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tag') === tag);
    });
    $$('#mobileWeatherList .weather-filter-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tag') === tag);
    });
  }

  function syncBrandChips(brand) {
    $$('#brandFilterList .brand-filter-item').forEach(function (btn) {
      btn.classList.toggle('active', (btn.getAttribute('data-brand') || '') === brand);
    });
    $$('#mobileBrandList .brand-filter-item').forEach(function (btn) {
      btn.classList.toggle('active', (btn.getAttribute('data-brand') || '') === brand);
    });
  }

  function updateFilterStatusBar() {
    var modeEl = $('#filterStatusMode');
    var countEl = $('#filterStatusCount');
    if (modeEl) {
      var label = FILTER_MODE_LABELS[state.tag] || FILTER_MODE_LABELS[''];
      if (state.brand) {
        label += ' · Hãng: ' + state.brand;
      }
      modeEl.textContent = label;
    }
    if (countEl) countEl.textContent = state.totalProducts > 0 ? state.totalProducts + ' sản phẩm' : '';
  }

  /* ═══════════════════════════════════════════════════════════
     FILTER EVENTS
     ═══════════════════════════════════════════════════════════ */

  function bindFilterEvents() {
    $$('#weatherFilterList .weather-filter-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tag = btn.getAttribute('data-tag');
        state.page = 1;
        applyAccent(state.tag);
        syncFilterChips(state.tag);
        updateFilterStatusBar();
        loadProducts();
      });
    });

    $$('#mobileWeatherList .weather-filter-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tag = btn.getAttribute('data-tag');
        state.page = 1;
        applyAccent(state.tag);
        syncFilterChips(state.tag);
        updateFilterStatusBar();
        loadProducts();
      });
    });

    $$('#brandFilterList .brand-filter-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.brand = btn.getAttribute('data-brand') || '';
        state.page = 1;
        syncBrandChips(state.brand);
        updateFilterStatusBar();
        loadProducts();
      });
    });

    $$('#mobileBrandList .brand-filter-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.brand = btn.getAttribute('data-brand') || '';
        state.page = 1;
        syncBrandChips(state.brand);
        updateFilterStatusBar();
        loadProducts();
      });
    });

    var sidebarSort = $('#sidebarSort');
    var mobileSort  = $('#mobileSort');
    if (sidebarSort) sidebarSort.addEventListener('change', function () {
      state.sort = this.value; state.page = 1;
      if (mobileSort) mobileSort.value = this.value;
      loadProducts();
    });
    if (mobileSort) mobileSort.addEventListener('change', function () {
      state.sort = this.value; state.page = 1;
      if (sidebarSort) sidebarSort.value = this.value;
      loadProducts();
    });
  }

  /* ═══════════════════════════════════════════════════════════
     SEARCH
     ═══════════════════════════════════════════════════════════ */

  function bindSearchInputs() {
    var desktopSearch = $('#sidebarSearch');
    var mobileSearch  = $('#mobileSearch');

    function onSearch(val) {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.keyword = val.trim();
        state.page = 1;
        loadProducts();
      }, 350);
    }

    if (desktopSearch) desktopSearch.addEventListener('input', function () {
      onSearch(this.value);
      if (mobileSearch) mobileSearch.value = this.value;
    });
    if (mobileSearch) mobileSearch.addEventListener('input', function () {
      onSearch(this.value);
      if (desktopSearch) desktopSearch.value = this.value;
    });
  }

  /* ═══════════════════════════════════════════════════════════
     PRICE RANGE
     ═══════════════════════════════════════════════════════════ */

  function bindPriceRange() {
    var slider = $('#priceRangeSlider');
    var label  = $('#priceRangeValue');
    var mSlider = $('#mobilePriceSlider');
    var mLabel  = $('#mobilePriceValue');

    function onPriceChange(val) {
      var num = parseInt(val, 10);
      state.maxPrice = num;
      var text = num >= 2000000 ? 'Tất cả' : WS.formatPrice(num);
      if (label)  label.textContent  = text;
      if (mLabel) mLabel.textContent = text;
      if (slider)  slider.value  = num;
      if (mSlider) mSlider.value = num;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { state.page = 1; loadProducts(); }, 400);
    }

    if (slider) slider.addEventListener('input', function () { onPriceChange(this.value); });
    if (mSlider) mSlider.addEventListener('input', function () { onPriceChange(this.value); });
  }

  /* ═══════════════════════════════════════════════════════════
     GRID TOGGLE
     ═══════════════════════════════════════════════════════════ */

  function bindGridToggle() {
    var grid = $('#shopGrid');
    $$('#gridToggle .grid-toggle-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cols = parseInt(btn.getAttribute('data-cols'), 10);
        state.gridCols = cols;
        grid.className = 'shop-product-grid grid-' + cols;
        $$('#gridToggle .grid-toggle-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════
     BOTTOM SHEET (Mobile)
     ═══════════════════════════════════════════════════════════ */

  function bindBottomSheet() {
    var fab     = $('#mobileFilterFab');
    var overlay = $('#bottomsheetOverlay');
    var sheet   = $('#bottomsheet');

    function openSheet() {
      overlay.classList.add('open');
      sheet.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeSheet() {
      overlay.classList.remove('open');
      sheet.classList.remove('open');
      document.body.style.overflow = '';
    }

    if (fab) fab.addEventListener('click', openSheet);
    if (overlay) overlay.addEventListener('click', closeSheet);
  }

  /* ═══════════════════════════════════════════════════════════
     PRODUCTS — LOAD + RENDER + SORT (PHASE 3B & 3E)
     ═══════════════════════════════════════════════════════════ */

  function loadProducts() {
    var grid = $('#shopGrid');
    grid.innerHTML = '<div class="shop-empty-state"><div class="shop-empty-icon">🔄</div><div class="shop-empty-title">Đang tải sản phẩm...</div></div>';

    // Show/hide marketing sections container dynamically based on search/filter/page state
    var marketingContainer = $('#marketingSectionsContainer');
    if (marketingContainer) {
      if (state.tag !== '' || state.brand !== '' || state.keyword !== '' || state.page !== 1) {
        marketingContainer.style.display = 'none';
      } else {
        marketingContainer.style.display = 'block';
      }
    }

    var params = { page: state.page, limit: state.limit, sort: state.sort };
    if (state.tag)     params.weatherTag = state.tag;
    if (state.brand)   params.brand      = state.brand;
    if (state.keyword) params.keyword    = state.keyword;

    WS.getProducts(params)
      .then(function (res) {
        if (!res || !res.success) {
          grid.innerHTML = '<div class="shop-empty-state"><div class="shop-empty-icon">⚠️</div><div class="shop-empty-title">Không thể tải sản phẩm</div></div>';
          return;
        }
        var products = res.products || [];
        if (WS && WS.saveProductsToCache) {
          WS.saveProductsToCache(products);
        }

        // Fallback for partial keyword search if backend returns 0 results
        if (state.keyword && products.length === 0) {
          var fallbackParams = Object.assign({}, params);
          delete fallbackParams.keyword;
          fallbackParams.limit = 100; // fetch all products to filter client-side
          fallbackParams.page = 1;
          
          return WS.getProducts(fallbackParams).then(function (fallbackRes) {
            if (fallbackRes && fallbackRes.success) {
              var allProducts = fallbackRes.products || [];
              if (WS && WS.saveProductsToCache) {
                WS.saveProductsToCache(allProducts);
              }
              var kw = state.keyword.toLowerCase().trim();
              var filtered = allProducts.filter(function (p) {
                var nameMatch = p.name && p.name.toLowerCase().indexOf(kw) !== -1;
                var descMatch = p.description && p.description.toLowerCase().indexOf(kw) !== -1;
                return nameMatch || descMatch;
              });
              processLoadedProducts(filtered, fallbackRes, true);
            } else {
              processLoadedProducts([], res, false);
            }
          });
        } else {
          processLoadedProducts(products, res, false);
        }
      })
      .catch(function (err) {
        grid.innerHTML = '<div class="shop-empty-state"><div class="shop-empty-icon">❌</div><div class="shop-empty-title">' + esc(err.message || 'Lỗi tải dữ liệu') + '</div></div>';
      });

    function processLoadedProducts(products, res, isFallback) {
      // Client-side price filter
      if (state.maxPrice < 2000000) {
        products = products.filter(function (p) {
          var price = p.salePrice || p.price;
          return price <= state.maxPrice;
        });
      }

      // Client-side brand filter
      if (state.brand) {
        products = products.filter(function (p) {
          return p.brand === state.brand;
        });
      }

      // client-side priority weather sorting (PHASE 3B)
      var priorityTag = '';
      if (state.activeWeather) {
        var id = state.activeWeather.weatherId || 800;
        var uv = state.activeWeather.uvi || 0;
        var temp = state.activeWeather.temp || 25;
        if (id >= 200 && id < 600) priorityTag = 'rain';
        else if (id >= 600 && id < 700) priorityTag = 'cold';
        else if (temp <= 18) priorityTag = 'cold';
        else if (id === 800 || uv >= 6 || temp >= 32) priorityTag = 'sunny';
      }

      if (priorityTag) {
        products.sort(function (a, b) {
          var aMatch = a.weatherTags && a.weatherTags.indexOf(priorityTag) !== -1;
          var bMatch = b.weatherTags && b.weatherTags.indexOf(priorityTag) !== -1;
          var aAll = a.weatherTags && a.weatherTags.indexOf('all') !== -1;
          var bAll = b.weatherTags && b.weatherTags.indexOf('all') !== -1;

          if (aMatch && !bMatch) return -1;
          if (!aMatch && bMatch) return 1;
          if (aAll && !bAll) return -1;
          if (!aAll && bAll) return 1;
          return 0;
        });
      }

      // Client-side weather filter (Phase 5 fix - Bug 4)
      if (state.tag) {
        products = products.filter(function (p) {
          return p.weatherTags && (p.weatherTags.indexOf(state.tag) !== -1 || p.weatherTags.indexOf('all') !== -1);
        });
      }

      if (isFallback) {
        state.totalProducts = products.length;
        var limit = state.limit;
        var page = state.page;
        var totalPages = Math.ceil(products.length / limit);
        var startIndex = (page - 1) * limit;
        var paginatedProducts = products.slice(startIndex, startIndex + limit);

        updateFilterStatusBar();

        if (!paginatedProducts.length) {
          grid.innerHTML = '<div class="shop-empty-state"><div class="shop-empty-icon">📦</div><div class="shop-empty-title">Không có sản phẩm phù hợp</div><div class="shop-empty-sub">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</div></div>';
          return;
        }
        renderProducts(paginatedProducts);
        renderPagination(totalPages, page);
      } else {
        state.totalProducts = res.total || products.length;
        if (state.tag) {
          state.totalProducts = products.length;
        }

        updateFilterStatusBar();

        if (!products.length) {
          grid.innerHTML = '<div class="shop-empty-state"><div class="shop-empty-icon">📦</div><div class="shop-empty-title">Không có sản phẩm phù hợp</div><div class="shop-empty-sub">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</div></div>';
          return;
        }
        renderProducts(products);
        renderPagination(res.totalPages, res.currentPage);
      }
    }
  }

  function getProductFlashSale(product) {
    if (!state.activeSales || !state.activeSales.length) return null;
    for (var i = 0; i < state.activeSales.length; i++) {
      var sale = state.activeSales[i];
      if (sale.category === 'all' || (product.weatherTags && product.weatherTags.indexOf(sale.category) !== -1)) {
        return sale;
      }
    }
    return null;
  }

  function renderProductsHtml(products) {
    return products.map(function (p) {
      var price     = p.salePrice || p.price;
      var originalPrice = p.price;
      var imgSrc    = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
      var catName   = p.category && p.category.name ? p.category.name : '';
      
      var discount  = (p.salePrice && p.salePrice < p.price)
        ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
      
      var sale = getProductFlashSale(p);
      var isFlash = false;
      if (sale) {
        var base = p.salePrice || p.price;
        price = base * (1 - sale.discount / 100);
        originalPrice = base;
        discount = sale.discount;
        isFlash = true;
      }

      var stockLow  = p.stock > 0 && p.stock <= 5;
      var stockOut  = p.stock <= 0;
      var tags      = p.weatherTags && p.weatherTags[0] ? p.weatherTags[0] : '';
      var tagLabel  = '';
      if (tags === 'rain')  tagLabel = '☔ Đồ mưa';
      else if (tags === 'sunny') tagLabel = '☀️ Nắng nóng';
      else if (tags === 'cold')  tagLabel = '❄️ Mùa lạnh';
      else if (tags === 'windy') tagLabel = '💨 Gió';
      else if (tags === 'all')   tagLabel = '🌀 Thường ngày';

      var priorityTag = '';
      if (state.activeWeather) {
        var wid = state.activeWeather.weatherId || 800;
        var uv = state.activeWeather.uvi || 0;
        var temp = state.activeWeather.temp || 25;
        if (wid >= 200 && wid < 600) priorityTag = 'rain';
        else if (wid >= 600 && wid < 700) priorityTag = 'cold';
        else if (temp <= 18) priorityTag = 'cold';
        else if (wid === 800 || uv >= 6 || temp >= 32) priorityTag = 'sunny';
      }

      var isMatchingPriority = false;
      if (priorityTag && p.weatherTags && p.weatherTags.indexOf(priorityTag) !== -1) {
        isMatchingPriority = true;
      }

      var ratingVal = p.ratings && p.ratings.avg ? p.ratings.avg : 5;
      var starsHtml = '';
      for (var s = 1; s <= 5; s++) {
        starsHtml += s <= Math.round(ratingVal) ? '★' : '☆';
      }

      var badgeHtml = '';
      if (isFlash) {
        badgeHtml = '<span class="ob-badge-flash">⚡ -' + discount + '%</span>';
      } else if (discount) {
        badgeHtml = '<span class="ob-badge-discount">-' + discount + '%</span>';
      }

      var stockHtml = '';
      if (stockOut) {
        stockHtml = '<div class="ob-stock-low" style="color: var(--danger);">❌ Hết hàng</div>';
      } else if (stockLow) {
        stockHtml = '<div class="ob-stock-low">⚠️ Chỉ còn ' + p.stock + '</div>';
      } else {
        stockHtml = '<div class="ob-stock-normal">✓ Sẵn có</div>';
      }

      return '<a href="' + WS.toAppPath('/pages/product.html?id=' + p._id) + '" class="ob-card" data-weather="' + (p.weatherTags ? p.weatherTags.join(',') : '') + '"> '
        + badgeHtml
        + (isMatchingPriority ? '<span class="ob-badge-recommend">🌟 Gợi ý theo thời tiết</span>' : '')
        + '<div class="ob-card-img">'
            + (imgSrc ? '<img src="' + imgSrc + '" alt="' + esc(p.name) + '" loading="lazy">' : '🛍️')
        + '</div>'
        + '<div class="ob-card-body">'
          + '<div class="ob-card-cat">' + esc(catName) + '</div>'
          + '<div class="ob-card-name">' + esc(p.name) + '</div>'
          
          + '<div class="ob-price-row">'
            + '<div class="ob-price-block">'
              + '<span class="ob-price">' + WS.formatPrice(price) + '</span>'
              + (discount ? '<span class="ob-price-orig">' + WS.formatPrice(originalPrice) + '</span>' : '')
            + '</div>'
          + '</div>'

          + '<div class="ob-card-meta">'
            + '<div class="ob-rating" title="' + ratingVal + ' sao">' + starsHtml + '</div>'
            + stockHtml
          + '</div>'

          + '<div class="ob-card-actions">'
            + '<button class="ob-quick-add" data-id="' + p._id + '" type="button" ' + (stockOut ? 'disabled' : '') + '>'
              + '<span class="qa-icon">+</span>'
              + '<span class="qa-text">Thêm</span>'
            + '</button>'
            + '<button class="ob-buy-now" data-id="' + p._id + '" type="button" ' + (stockOut ? 'disabled' : '') + '>Mua ngay</button>'
          + '</div>'

        + '</div>'
      + '</a>';
    }).join('');
  }

  function bindProductCardEvents(container) {
    container.querySelectorAll('.ob-quick-add').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        quickAdd(btn.getAttribute('data-id'), btn);
      });
    });
    container.querySelectorAll('.ob-buy-now').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        buyNow(btn.getAttribute('data-id'));
      });
    });
  }

  function renderProducts(products) {
    var grid = $('#shopGrid');
    grid.innerHTML = renderProductsHtml(products);
    bindProductCardEvents(grid);
  }

  var bannerCountdownTimers = [];

  function renderFlashSaleBanners() {
    bannerCountdownTimers.forEach(clearInterval);
    bannerCountdownTimers = [];

    var container = $('#flashSaleBannerContainer');
    if (!container) return;

    if (!state.activeSales || !state.activeSales.length) {
      container.innerHTML = '';
      return;
    }

    var dismissed = JSON.parse(sessionStorage.getItem('ws_dismissed_sales') || '[]');
    var visibleSales = state.activeSales.filter(function(s) {
      return dismissed.indexOf(s._id) === -1;
    });

    if (!visibleSales.length) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = visibleSales.map(function(s) {
      var catLabel = s.category === 'rain' ? '☔ Đồ mưa' :
                     s.category === 'sunny' ? '☀️ Nắng nóng' :
                     s.category === 'cold' ? '❄️ Mùa lạnh' : '🌀 Tất cả';
      
      return '<div class="flash-sale-banner" id="banner-' + s._id + '">' +
        '<div class="fs-banner-content">' +
          '<div class="fs-banner-icon">⚡</div>' +
          '<div class="fs-banner-text">' +
            '<div class="fs-banner-title">' + esc(s.title) + ' <span>' + catLabel + '</span></div>' +
            '<div class="fs-banner-desc">Giảm giá siêu mạnh ' + s.discount + '% áp dụng cho các sản phẩm trong danh mục.</div>' +
          '</div>' +
        '</div>' +
        '<div class="fs-banner-right">' +
          '<div class="fs-banner-countdown" id="banner-countdown-' + s._id + '">--:--:--</div>' +
          '<button class="fs-banner-dismiss" data-id="' + s._id + '" aria-label="Đóng">✕</button>' +
        '</div>' +
      '</div>';
    }).join('');

    container.querySelectorAll('.fs-banner-dismiss').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var id = btn.getAttribute('data-id');
        var dismissed = JSON.parse(sessionStorage.getItem('ws_dismissed_sales') || '[]');
        dismissed.push(id);
        sessionStorage.setItem('ws_dismissed_sales', JSON.stringify(dismissed));
        
        var bannerEl = document.getElementById('banner-' + id);
        if (bannerEl) bannerEl.remove();
      });
    });

    visibleSales.forEach(function(s) {
      var el = document.getElementById('banner-countdown-' + s._id);
      if (!el) return;
      var endTime = new Date(s.endTime).getTime();

      var timer = setInterval(function() {
        var now = new Date().getTime();
        var diff = endTime - now;

        if (diff <= 0) {
          clearInterval(timer);
          el.textContent = 'Đã kết thúc';
          return;
        }

        var hrs = Math.floor(diff / (1000 * 60 * 60));
        var mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        var secs = Math.floor((diff % (1000 * 60)) / 1000);

        el.textContent = 
          String(hrs).padStart(2, '0') + ':' + 
          String(mins).padStart(2, '0') + ':' + 
          String(secs).padStart(2, '0');
      }, 1000);

      bannerCountdownTimers.push(timer);
    });
  }

  function renderMarketingSections() {
    var container = $('#marketingSectionsContainer');
    if (!container) return;

    if (state.tag !== '' || state.brand !== '' || state.keyword !== '' || state.page !== 1) {
      container.style.display = 'none';
      return;
    }

    container.style.display = 'block';
    
    var html = '<div style="margin-bottom: 24px;">' +
      '<div class="marketing-section-title">✨ Danh mục nổi bật</div>' +
      '<div class="featured-categories-grid">' +
        '<div class="featured-cat-card cat-rain" data-tag="rain">' +
          '<div class="featured-cat-icon">☔</div>' +
          '<div class="featured-cat-name">Đồ Mưa (Rain Mode)</div>' +
          '<div class="featured-cat-desc">Trang phục chống nước cao cấp</div>' +
        '</div>' +
        '<div class="featured-cat-card cat-sunny" data-tag="sunny">' +
          '<div class="featured-cat-icon">☀</div>' +
          '<div class="featured-cat-name">Nắng Nóng (Sunny Mode)</div>' +
          '<div class="featured-cat-desc">Thời trang mát mẻ ngày hè</div>' +
        '</div>' +
        '<div class="featured-cat-card cat-cold" data-tag="cold">' +
          '<div class="featured-cat-icon">❄</div>' +
          '<div class="featured-cat-name">Mùa Lạnh (Cold Mode)</div>' +
          '<div class="featured-cat-desc">Giữ ấm tối đa và phong cách</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    container.innerHTML = html;

    container.querySelectorAll('.featured-cat-card').forEach(function(card) {
      card.addEventListener('click', function() {
        var tag = card.getAttribute('data-tag');
        state.tag = tag;
        state.page = 1;
        applyAccent(state.tag);
        syncFilterChips(state.tag);
        updateFilterStatusBar();
        loadProducts();
      });
    });

    loadMarketingData();
  }

  function loadMarketingData() {
    Promise.all([
      WS.getProducts({ sort: '-sold', limit: 4 }),
      WS.getProducts({ sort: '-createdAt', limit: 4 })
    ])
    .then(function(results) {
      var bestSellers = (results[0] && results[0].success) ? results[0].products : [];
      var newArrivals = (results[1] && results[1].success) ? results[1].products : [];
      
      var container = document.getElementById('marketingSectionsContainer');
      if (!container || state.tag !== '' || state.brand !== '' || state.keyword !== '' || state.page !== 1) return;

      var bestSellersHtml = '';
      if (bestSellers.length) {
        bestSellersHtml = '<div style="margin-top: 32px;">' +
          '<div class="marketing-section-title">🔥 Sản phẩm bán chạy</div>' +
          '<div class="shop-product-grid grid-4" style="margin-bottom: 24px;">' +
            renderProductsHtml(bestSellers) +
          '</div>' +
        '</div>';
      }

      var newArrivalsHtml = '';
      if (newArrivals.length) {
        newArrivalsHtml = '<div style="margin-top: 32px;">' +
          '<div class="marketing-section-title">🆕 Hàng mới về</div>' +
          '<div class="shop-product-grid grid-4" style="margin-bottom: 24px;">' +
            renderProductsHtml(newArrivals) +
          '</div>' +
        '</div>';
      }

      container.innerHTML += bestSellersHtml + newArrivalsHtml;
      bindProductCardEvents(container);
    })
    .catch(function(err) {
      console.error('Error loading marketing sections:', err);
    });
  }

  function buyNow(id) {
    WS.getProductById(id)
      .then(function(res) {
        if (res && res.success) {
          var p = res.product;
          var sale = getProductFlashSale(p);
          if (sale) {
            var base = p.salePrice || p.price;
            p.salePrice = base * (1 - sale.discount / 100);
          }
          WS.addToCart(p, 1);
          window.location.href = WS.toAppPath('/pages/checkout.html');
        }
      })
      .catch(function(err) {
        console.error('Error in buyNow:', err);
      });
  }

  /* ── Quick Add Animation ─────────────────────────────────── */
  function quickAdd(id, btn) {
    btn.disabled = true;
    var qaIcon = btn.querySelector('.qa-icon');
    var qaText = btn.querySelector('.qa-text');
    if (qaIcon) qaIcon.textContent = '…';
    if (qaText) qaText.textContent = '';

    WS.getProductById(id)
      .then(function (res) {
        if (res && res.success) {
          var p = res.product;
          var sale = getProductFlashSale(p);
          if (sale) {
            var base = p.salePrice || p.price;
            p.salePrice = base * (1 - sale.discount / 100);
          }
          WS.addToCart(p, 1);
          btn.classList.add('qa-success');
          if (qaIcon) qaIcon.textContent = '✓';
          if (qaText) qaText.textContent = 'Đã thêm';
          setTimeout(function () {
            btn.classList.remove('qa-success');
            if (qaIcon) qaIcon.textContent = '+';
            if (qaText) qaText.textContent = 'Thêm';
            btn.disabled = false;
          }, 1200);
        } else {
          resetQuickAdd(btn);
        }
      })
      .catch(function () {
        resetQuickAdd(btn);
        WS.toast('Lỗi thêm vào giỏ', 'error');
      });
  }

  function resetQuickAdd(btn) {
    var qaIcon = btn.querySelector('.qa-icon');
    var qaText = btn.querySelector('.qa-text');
    if (qaIcon) qaIcon.textContent = '+';
    if (qaText) qaText.textContent = 'Thêm';
    btn.disabled = false;
  }

  /* ── Pagination ──────────────────────────────────────────── */
  function renderPagination(totalPages, current) {
    var pag = $('#pagination');
    if (!pag || totalPages <= 1) { if (pag) pag.innerHTML = ''; return; }

    var html = '<button class="ob-page-btn" id="prevBtn" ' + (current <= 1 ? 'disabled' : '') + '>‹</button>';
    for (var i = 1; i <= totalPages; i++) {
      html += '<button class="ob-page-btn' + (i === current ? ' active' : '') + '" data-page="' + i + '">' + i + '</button>';
    }
    html += '<button class="ob-page-btn" id="nextBtn" ' + (current >= totalPages ? 'disabled' : '') + '>›</button>';
    pag.innerHTML = html;

    pag.querySelectorAll('[data-page]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.page = parseInt(b.getAttribute('data-page'));
        loadProducts();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    var prev = document.getElementById('prevBtn');
    var next = document.getElementById('nextBtn');
    if (prev) prev.addEventListener('click', function () { state.page--; loadProducts(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { state.page++; loadProducts(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ═══════════════════════════════════════════════════════════
     MINI-CART
     ═══════════════════════════════════════════════════════════ */

  function bindMiniCart() {
    var openBtn   = $('.nav-cart');
    var closeBtn  = $('#minicartClose');
    var overlay   = $('#minicartOverlay');
    var drawer    = $('#minicart');
    var checkBtn  = $('#minicartCheckoutBtn');

    function openCart() {
      overlay.classList.add('open');
      drawer.classList.add('open');
      document.body.style.overflow = 'hidden';
      renderMiniCartItems();
    }
    function closeCart() {
      overlay.classList.remove('open');
      drawer.classList.remove('open');
      document.body.style.overflow = '';
    }

    if (openBtn)  openBtn.addEventListener('click', function (e) { e.preventDefault(); openCart(); });
    if (closeBtn) closeBtn.addEventListener('click', closeCart);
    if (overlay)  overlay.addEventListener('click', closeCart);

    if (checkBtn) checkBtn.addEventListener('click', function () {
      closeCart();
      window.location.href = WS.toAppPath('/pages/checkout.html');
    });

    var couponBtn = $('#minicartCouponBtn');
    if (couponBtn) couponBtn.addEventListener('click', function () {
      var code = ($('#minicartCoupon') || {}).value || '';
      if (code.trim()) {
        WS.toast('Mã giảm giá chưa được hỗ trợ', 'info');
      }
    });

    renderMiniCartItems();
  }

  function renderMiniCartItems() {
    var container = $('#minicartItems');
    var badge     = $('#minicartBadge');
    var subtotalEl= $('#minicartSubtotal');
    var shippingEl= $('#minicartShipping');
    var totalEl   = $('#minicartTotal');
    var checkBtn  = $('#minicartCheckoutBtn');
    var cart      = WS.getCart();

    var count = WS.getCartCount();
    if (badge) badge.textContent = count;

    if (!cart.length) {
      container.innerHTML = '<div class="minicart-empty"><div class="minicart-empty-icon">🛒</div><div class="minicart-empty-text">Giỏ hàng trống</div></div>';
      if (subtotalEl) subtotalEl.textContent = '0₫';
      if (shippingEl) shippingEl.textContent = 'Miễn phí';
      if (totalEl)    totalEl.textContent    = '0₫';
      if (checkBtn)   checkBtn.disabled      = true;
      return;
    }

    container.innerHTML = cart.map(function (item) {
      var unitPrice = item.salePrice || item.price;
      return '<div class="minicart-item">'
        + '<div class="minicart-item-img">'
          + (item.image ? '<img src="' + item.image + '" alt="' + esc(item.name) + '">' : '')
        + '</div>'
        + '<div class="minicart-item-info">'
          + '<div class="minicart-item-name">' + esc(item.name) + '</div>'
          + '<div class="minicart-item-price">' + WS.formatPrice(unitPrice) + '</div>'
          + '<div class="minicart-qty">'
            + '<button type="button" class="minicart-qty-btn" data-action="dec" data-id="' + item._id + '">−</button>'
            + '<span class="minicart-qty-val">' + item.quantity + '</span>'
            + '<button type="button" class="minicart-qty-btn" data-action="inc" data-id="' + item._id + '">+</button>'
          + '</div>'
        + '</div>'
        + '<button type="button" class="minicart-item-remove" data-id="' + item._id + '" title="Xóa">🗑</button>'
      + '</div>';
    }).join('');

    container.querySelectorAll('.minicart-qty-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id     = btn.getAttribute('data-id');
        var action = btn.getAttribute('data-action');
        var cart   = WS.getCart();
        for (var i = 0; i < cart.length; i++) {
          if (cart[i]._id === id) {
            var newQty = action === 'inc' ? cart[i].quantity + 1 : cart[i].quantity - 1;
            WS.updateCartItemQty(id, newQty);
            break;
          }
        }
      });
    });

    container.querySelectorAll('.minicart-item-remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        WS.removeFromCart(btn.getAttribute('data-id'));
      });
    });

    var subtotal = WS.getCartTotal();
    var shipping = subtotal >= SHIPPING_FREE_THRESHOLD ? 0 : SHIPPING_FEE;
    var total    = subtotal + shipping;

    if (subtotalEl) subtotalEl.textContent = WS.formatPrice(subtotal);
    if (shippingEl) shippingEl.textContent = shipping === 0 ? 'Miễn phí' : WS.formatPrice(shipping);
    if (totalEl)    totalEl.textContent    = WS.formatPrice(total);
    if (checkBtn)   checkBtn.disabled      = false;
  }

  /* ── Utility ─────────────────────────────────────────────── */
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ── Boot ────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
