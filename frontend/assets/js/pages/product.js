(function (global) {
  'use strict';

  var quantity = 1;
  var currentSlideIndex = 0;
  var productImages = [];
  var activeSale = null;
  var countdownInterval = null;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function applyAccent(tag) {
    var body = document.body;
    body.className = 'obsidian-shop';
    var cls = 'accent-default';
    if (tag === 'rain') cls = 'accent-rain';
    else if (tag === 'sunny') cls = 'accent-sunny';
    else if (tag === 'cold') cls = 'accent-cold';
    body.classList.add(cls);
  }

  function getWeatherTagLabel(tag) {
    if (tag === 'rain') return '☔ Đồ mưa';
    if (tag === 'sunny') return '☀️ Nắng nóng';
    if (tag === 'cold') return '❄️ Mùa lạnh';
    if (tag === 'windy') return '💨 Gió';
    return '🌀 Thường ngày';
  }

  function init() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');

    if (!id) {
      WS.toast('Không tìm thấy ID sản phẩm', 'error');
      setTimeout(function () { window.location.href = WS.toAppPath('/pages/shop.html'); }, 1500);
      return;
    }

    WS.getProductById(id)
      .then(function (res) {
        if (res && res.success && res.product) {
          renderProduct(res.product);
        } else {
          showEmptyState();
        }
      })
      .catch(function (err) {
        showEmptyState(err.message);
      });
  }

  function showEmptyState(msg) {
    var container = document.getElementById('productContainer');
    container.innerHTML = 
      '<div class="product-loading">' +
        '<div style="font-size: 48px;">📦</div>' +
        '<div style="font-weight:700;">Không tìm thấy sản phẩm</div>' +
        '<div style="font-size:13px; color:var(--obsidian-text-3);">' + esc(msg || 'Vui lòng kiểm tra lại đường dẫn.') + '</div>' +
        '<a href="/pages/shop.html" class="btn btn-primary mt-2">← Quay lại cửa hàng</a>' +
      '</div>';
  }

  function renderProduct(p) {
    productImages = p.images && p.images.length ? p.images : [];
    if (!productImages.length) productImages.push('');
    currentSlideIndex = 0;

    var tag = p.weatherTags && p.weatherTags[0] ? p.weatherTags[0] : '';
    applyAccent(tag);

    document.title = esc(p.name) + ' — WeatherClear';

    var container = document.getElementById('productContainer');
    container.innerHTML = 
      '<div class="product-gallery">' +
        '<div class="hero-image-wrapper">' +
          '<button class="nav-arrow prev-arrow" id="prevSlide" style="' + (productImages.length <= 1 ? 'display:none;' : '') + '">‹</button>' +
          '<div class="hero-image-zoom" id="heroImageContainer">' +
            (productImages[0]
              ? '<img src="' + esc(WS.resolveImgSrc(productImages[0])) + '" alt="' + esc(p.name) + '">'
              : '<div class="img-placeholder">🛍️</div>') +
          '</div>' +
          '<button class="nav-arrow next-arrow" id="nextSlide" style="' + (productImages.length <= 1 ? 'display:none;' : '') + '">›</button>' +
          '<button class="zoom-btn" id="openFullscreen">🔍 Zoom</button>' +
        '</div>' +
        '<div class="zoom-toggle-wrapper">' +
          '<input type="checkbox" id="zoomToggle" checked>' +
          '<label for="zoomToggle">Phóng to khi di chuột</label>' +
        '</div>' +
        '<div class="thumbnail-strip" id="thumbnailStrip">' +
          productImages.map(function (img, idx) {
            return '<div class="thumb-item' + (idx === 0 ? ' active' : '') + '" data-index="' + idx + '">' +
              (img ? '<img src="' + esc(WS.resolveImgSrc(img)) + '" alt="Thumbnail ' + idx + '">' : '🛍️') +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="product-info-panel" id="productInfoPanel">' +
        (p.category && p.category.name ? '<div class="product-category">' + esc(p.category.name) + '</div>' : '') +
        '<h1 class="product-title">' + esc(p.name) + '</h1>' +
        
        '<div class="product-rating-row">' +
          '<span style="color:#ffaa00; font-size:16px;">★★★★★</span>' +
          '<span>(5.0 / 5) · ' + (p.ratings && p.ratings.count ? p.ratings.count : '12') + ' đánh giá</span>' +
        '</div>' +

        '<div class="product-price-row">' +
          '<span class="product-price" id="productPrice">' + WS.formatPrice(p.salePrice || p.price) + '</span>' +
          '<span class="product-price-orig" id="productPriceOrig" style="' + ((p.salePrice && p.salePrice < p.price) ? '' : 'display:none;') + '">' + WS.formatPrice(p.price) + '</span>' +
          '<span id="discountBadgeWrapper">' +
            ((p.salePrice && p.salePrice < p.price) ? '<span class="product-discount-pill">-' + Math.round((1 - p.salePrice / p.price) * 100) + '%</span>' : '') +
          '</span>' +
        '</div>' +

        '<!-- Weather Compatibility Widget -->' +
        '<div class="weather-compact-widget" id="weatherCompactWidget"></div>' +

        '<div style="display:flex; flex-direction:column; gap:8px;">' +
          '<div class="product-meta-item">📦 Trạng thái: ' + 
            '<span style="font-weight:700; color:' + (p.stock <= 0 ? 'var(--danger)' : p.stock <= 5 ? 'var(--warning)' : 'var(--success)') + '">' + 
              (p.stock <= 0 ? 'Hết hàng' : p.stock <= 5 ? 'Chỉ còn ' + p.stock + ' sản phẩm' : 'Còn hàng') + 
            '</span>' +
          '</div>' +
        '</div>' +

        '<div style="margin-top:8px;">' +
          '<div class="selector-label">Số lượng</div>' +
          '<div class="qty-selector">' +
            '<button class="qty-btn" id="qtyMinus" type="button">−</button>' +
            '<input type="text" class="qty-value" id="qtyValue" value="1" readonly>' +
            '<button class="qty-btn" id="qtyPlus" type="button">+</button>' +
          '</div>' +
        '</div>' +

        '<div class="product-actions" id="productActionsRow">' +
          '<button class="btn-add-cart" id="btnAddCart" type="button" ' + (p.stock <= 0 ? 'disabled' : '') + '>🛒 Thêm vào giỏ</button>' +
          '<button class="btn-buy-now" id="btnBuyNow" type="button" ' + (p.stock <= 0 ? 'disabled' : '') + '>⚡ Mua ngay</button>' +
        '</div>' +
      '</div>';

    // Description & Advice section
    var descSection = document.getElementById('productDescSection');
    if (descSection) {
      descSection.innerHTML = 
        '<div class="product-desc-layout">' +
          '<div class="desc-card">' +
            '<h3><span class="icon">📝</span> <span class="text">Chi tiết sản phẩm</span></h3>' +
            '<div class="desc-content" style="margin-bottom: 28px;">' + esc(p.description || 'Chưa có mô tả chi tiết cho sản phẩm này.').replace(/\n/g, '<br>') + '</div>' +
            '<h3><span class="icon">⚙️</span> <span class="text">Thông số kỹ thuật & Chi tiết</span></h3>' +
            '<div class="specs-table-wrapper" style="overflow-x: auto;">' +
            '  <table class="specs-table">' +
            '    <tr>' +
            '      <td>Hãng sản xuất</td>' +
            '      <td>' + esc(p.brand || 'Khác') + '</td>' +
            '    </tr>' +
            '    <tr>' +
            '      <td>Nguồn gốc / Xuất xứ</td>' +
            '      <td>' + esc(p.originAddress || 'Không xác định') + '</td>' +
            '    </tr>' +
            '    <tr>' +
            '      <td>Thông số kỹ thuật</td>' +
            '      <td>' + esc(p.specifications || 'Tiêu chuẩn') + '</td>' +
            '    </tr>' +
            '  </table>' +
            '</div>' +
          '</div>' +
          '<div class="advice-card" id="productAdviceCard" style="display: none;"></div>' +
        '</div>';
    }

    renderWeatherScore(p, null); // Render default state of consolidated widget
    loadWeatherAdvice(p);

    bindGalleryEvents();
    bindQtyEvents(p);
    bindCartEvents(p);

    var heroContainer = document.getElementById('heroImageContainer');
    if (heroContainer) initZoom(heroContainer);

    checkProductFlashSale(p);
  }

  function renderCompatibilityCard(p) {
    // Consolidated into renderWeatherScore
  }

  function loadWeatherAdvice(p) {
    var city = WS.getLastCity();
    var adviceCard = document.getElementById('productAdviceCard');
    if (!adviceCard) return;

    WS.getCurrentWeather({ city: city })
      .then(function (res) {
        if (!res || !res.success || !res.weather) return;
        var w = res.weather;
        
        // Render Weather Match Score Card (Enhancement)
        try {
          renderWeatherScore(p, w);
        } catch (scoreErr) {
          console.error('[product.js] Error rendering weather match score:', scoreErr);
        }

        var id = w.weatherId || 800;
        var uv = w.uvi || 0;
        var temp = w.temp || 25;

        var weatherTag = 'all';
        if (id >= 200 && id < 600) weatherTag = 'rain';
        else if (id >= 600 && id < 700) weatherTag = 'cold';
        else if (temp <= 18) weatherTag = 'cold';
        else if (id === 800 || uv >= 6 || temp >= 32) weatherTag = 'sunny';
        else if (w.windSpeed > 25) weatherTag = 'windy';

        var pTags = p.weatherTags || [];
        var advice = '';
        var pNameLower = p.name.toLowerCase();

        if (weatherTag === 'rain' && pTags.indexOf('rain') !== -1) {
          advice = '🌧️ Hôm nay có khả năng mưa. Sản phẩm này giúp bảo vệ cơ thể khỏi nước mưa và độ ẩm hiệu quả.';
        } else if (weatherTag === 'sunny' && pTags.indexOf('sunny') !== -1) {
          advice = '☀️ Chỉ số UV và nắng nóng hôm nay khá cao. Sản phẩm hỗ trợ bảo vệ làn da và giảm tác hại nhiệt độ.';
        } else if (weatherTag === 'cold' && pTags.indexOf('cold') !== -1) {
          advice = '❄️ Nhiệt độ ngoài trời đang khá thấp. Sản phẩm này giữ ấm tối đa và cản lạnh cho cơ thể.';
        } else if (temp > 28 && (pNameLower.indexOf('nước') !== -1 || pNameLower.indexOf('bình') !== -1)) {
          advice = '💧 Thời tiết bên ngoài khá oi bức (' + temp + '°C), cơ thể dễ bị mất nước. Đừng quên mang theo bình nước để bổ sung ẩm kịp thời.';
        } else {
          advice = '✨ Thiết kế đa năng, bền bỉ và thoải mái. Thích hợp sử dụng hàng ngày trong điều kiện thời tiết hôm nay tại ' + esc(city) + '.';
        }

        var icon = '🌤️';
        if (weatherTag === 'sunny') icon = '☀️';
        else if (weatherTag === 'rain') icon = '🌧️';
        else if (weatherTag === 'cold') icon = '❄️';
        else if (weatherTag === 'windy') icon = '💨';

        adviceCard.innerHTML = 
          '<h3><span class="icon">💡</span> <span class="text">Đề xuất thời tiết</span></h3>' +
          '<div class="advice-card-body">' +
            '<div class="advice-city-info">' +
              '<span class="aci-icon">' + icon + '</span>' +
              '<div>' +
                '<div class="aci-city"><strong>' + esc(city) + '</strong></div>' +
                '<div class="aci-details">' + temp + '°C · UV: ' + uv + ' · Thích hợp: ' + getWeatherTagLabel(weatherTag) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="advice-text">' + esc(advice) + '</div>' +
          '</div>';
        adviceCard.style.display = 'block';
      })
      .catch(function (err) {
        console.error('[product.js] loadWeatherAdvice error:', err);
      });
  }

  function initZoom(container) {
    var img = container.querySelector('img');
    if (!img) return;

    var zoomToggle = document.getElementById('zoomToggle');
    if (zoomToggle) {
      container.style.cursor = zoomToggle.checked ? 'zoom-in' : 'default';
      
      zoomToggle.addEventListener('change', function () {
        if (!zoomToggle.checked) {
          img.style.transform = 'scale(1)';
          img.style.transformOrigin = 'center center';
          container.style.cursor = 'default';
        } else {
          container.style.cursor = 'zoom-in';
        }
      });
    }

    container.addEventListener('mousemove', function (e) {
      var activeToggle = document.getElementById('zoomToggle');
      if (activeToggle && !activeToggle.checked) {
        img.style.transform = 'scale(1)';
        img.style.transformOrigin = 'center center';
        container.style.cursor = 'default';
        return;
      }

      container.style.cursor = 'zoom-in';
      var rect = container.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      
      var xPct = (x / rect.width) * 100;
      var yPct = (y / rect.height) * 100;
      
      img.style.transformOrigin = xPct + '% ' + yPct + '%';
      img.style.transform = 'scale(1.8)';
    });

    container.addEventListener('mouseleave', function () {
      img.style.transform = 'scale(1)';
      img.style.transformOrigin = 'center center';
    });
  }

  function bindGalleryEvents() {
    var prev = document.getElementById('prevSlide');
    var next = document.getElementById('nextSlide');
    var openFs = document.getElementById('openFullscreen');
    var strip = document.getElementById('thumbnailStrip');

    function showSlide(idx) {
      if (idx < 0 || idx >= productImages.length) return;
      currentSlideIndex = idx;
      
      var heroContainer = document.getElementById('heroImageContainer');
      if (heroContainer) {
        var src = productImages[idx] ? WS.resolveImgSrc(productImages[idx]) : '';
        heroContainer.innerHTML = src 
          ? '<img src="' + esc(src) + '" alt="Product Image">'
          : '<div class="img-placeholder">🛍️</div>';
        initZoom(heroContainer);
      }

      if (strip) {
        strip.querySelectorAll('.thumb-item').forEach(function (thumb) {
          thumb.classList.toggle('active', parseInt(thumb.getAttribute('data-index'), 10) === idx);
        });
      }
    }

    if (prev) prev.addEventListener('click', function () {
      var target = currentSlideIndex - 1;
      if (target < 0) target = productImages.length - 1;
      showSlide(target);
    });

    if (next) next.addEventListener('click', function () {
      var target = currentSlideIndex + 1;
      if (target >= productImages.length) target = 0;
      showSlide(target);
    });

    if (strip) {
      strip.querySelectorAll('.thumb-item').forEach(function (thumb) {
        thumb.addEventListener('click', function () {
          var idx = parseInt(thumb.getAttribute('data-index'), 10);
          showSlide(idx);
        });
      });
    }

    // Modal
    var modal = document.getElementById('galleryModal');
    var modalImg = document.getElementById('modalImg');
    var closeM = document.getElementById('closeModal');
    var prevM = document.getElementById('modalPrev');
    var nextM = document.getElementById('modalNext');

    if (openFs && modal && modalImg) {
      openFs.addEventListener('click', function () {
        var src = productImages[currentSlideIndex] ? WS.resolveImgSrc(productImages[currentSlideIndex]) : '';
        if (src) {
          modalImg.src = src;
          modal.classList.add('open');
          modal.style.display = 'flex';
          document.body.style.overflow = 'hidden';
        }
      });
    }

    function closeModal() {
      if (modal) {
        modal.classList.remove('open');
        modal.style.display = 'none';
        document.body.style.overflow = '';
      }
    }

    if (closeM) closeM.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    if (prevM) prevM.addEventListener('click', function (e) {
      e.stopPropagation();
      var target = currentSlideIndex - 1;
      if (target < 0) target = productImages.length - 1;
      showSlide(target);
      if (modalImg && productImages[target]) modalImg.src = WS.resolveImgSrc(productImages[target]);
    });

    if (nextM) nextM.addEventListener('click', function (e) {
      e.stopPropagation();
      var target = currentSlideIndex + 1;
      if (target >= productImages.length) target = 0;
      showSlide(target);
      if (modalImg && productImages[target]) modalImg.src = WS.resolveImgSrc(productImages[target]);
    });
  }

  function bindQtyEvents(p) {
    var qtyVal = document.getElementById('qtyValue');
    var minus = document.getElementById('qtyMinus');
    var plus = document.getElementById('qtyPlus');

    if (minus) minus.addEventListener('click', function () {
      if (quantity > 1) {
        quantity--;
        qtyVal.value = quantity;
      }
    });

    if (plus) plus.addEventListener('click', function () {
      var max = p.stock || 99;
      if (quantity < max) {
        quantity++;
        qtyVal.value = quantity;
      }
    });
  }

  function bindCartEvents(p) {
    var addBtn = document.getElementById('btnAddCart');
    var buyBtn = document.getElementById('btnBuyNow');

    function applyDiscountIfActive(product) {
      var cloned = Object.assign({}, product);
      if (activeSale) {
        var base = cloned.salePrice || cloned.price;
        cloned.salePrice = base * (1 - activeSale.discount / 100);
      }
      return cloned;
    }

    if (addBtn) addBtn.addEventListener('click', function () {
      var discountedP = applyDiscountIfActive(p);
      WS.addToCart(discountedP, quantity);
    });

    if (buyBtn) buyBtn.addEventListener('click', function () {
      var discountedP = applyDiscountIfActive(p);
      WS.addToCart(discountedP, quantity);
      window.location.href = WS.toAppPath('/pages/checkout.html');
    });
  }

  function checkProductFlashSale(p) {
    WS.getActiveFlashSales()
      .then(function (res) {
        if (!res || !res.success || !res.sales || !res.sales.length) return;
        
        for (var i = 0; i < res.sales.length; i++) {
          var s = res.sales[i];
          if (s.category === 'all' || (p.weatherTags && p.weatherTags.indexOf(s.category) !== -1)) {
            activeSale = s;
            break;
          }
        }

        if (activeSale) {
          renderFlashSaleInfo(p);
        }
      })
      .catch(function (err) {
        console.error('Error fetching active flash sales:', err);
      });
  }

  function renderFlashSaleInfo(p) {
    var basePrice = p.salePrice || p.price;
    var discountedPrice = basePrice * (1 - activeSale.discount / 100);
    
    var priceEl = document.getElementById('productPrice');
    var origPriceEl = document.getElementById('productPriceOrig');
    var badgeWrap = document.getElementById('discountBadgeWrapper');

    if (priceEl) priceEl.textContent = WS.formatPrice(discountedPrice);
    if (origPriceEl) {
      origPriceEl.textContent = WS.formatPrice(basePrice);
      origPriceEl.style.display = 'inline';
    }
    
    if (badgeWrap) {
      badgeWrap.innerHTML = '<span class="product-discount-pill">⚡ FLASH SALE -' + activeSale.discount + '%</span>';
    }

    var actionsRow = document.getElementById('productActionsRow');
    if (actionsRow) {
      var fsCountdownBox = document.createElement('div');
      fsCountdownBox.className = 'fs-active-countdown-box';
      fsCountdownBox.style.cssText = 'background: rgba(255, 140, 0, 0.06); border: 1px solid var(--accent-border); padding: 12px 16px; border-radius: 12px; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between;';
      fsCountdownBox.innerHTML = 
        '<div>' +
          '<div style="font-size: 11px; font-weight: 700; color: var(--accent); text-transform: uppercase;">CHIẾN DỊCH: ' + esc(activeSale.title) + '</div>' +
          '<div style="font-size: 12px; color: var(--obsidian-text-2); margin-top: 2px;">Cơ hội săn deal kết thúc sau:</div>' +
        '</div>' +
        '<div id="detailCountdown" style="font-family: monospace; font-size: 18px; font-weight: 800; color: #ff8c00; background: rgba(255, 140, 0, 0.1); padding: 6px 12px; border-radius: 8px; border: 1px solid rgba(255, 140, 0, 0.25);">--:--:--</div>';
      
      actionsRow.parentNode.insertBefore(fsCountdownBox, actionsRow);
    }

    var endTime = new Date(activeSale.endTime).getTime();
    var cdEl = document.getElementById('detailCountdown');

    countdownInterval = setInterval(function () {
      var now = new Date().getTime();
      var diff = endTime - now;

      if (diff <= 0) {
        clearInterval(countdownInterval);
        if (cdEl) {
          cdEl.textContent = 'Đã kết thúc';
          cdEl.style.color = 'var(--obsidian-text-3)';
        }
        return;
      }

      var hrs = Math.floor(diff / (1000 * 60 * 60));
      var mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      var secs = Math.floor((diff % (1000 * 60)) / 1000);

      if (cdEl) {
        cdEl.textContent = 
          String(hrs).padStart(2, '0') + ':' + 
          String(mins).padStart(2, '0') + ':' + 
          String(secs).padStart(2, '0');
      }
    }, 1000);
  }

  function renderWeatherScore(p, w) {
    var widget = document.getElementById('weatherCompactWidget');
    if (!widget) return;

    if (!WS.calculateWeatherScore) return;
    var res = WS.calculateWeatherScore(p, w);

    var reasonsHtml = '';
    if (res.reasons && res.reasons.length) {
      reasonsHtml = res.reasons.map(function (r) {
        var isWarning = r.indexOf('❌') !== -1 || r.indexOf('⚠') !== -1;
        var style = isWarning ? 'color:#f43f5e;' : 'color:#10b981;';
        return '<li class="weather-score-reason-item" style="' + style + '">' + esc(r) + '</li>';
      }).join('');
    }

    var summaryText = 'Sản phẩm này có độ tương thích thời tiết ở mức ' + res.level + ' trong ngày hôm nay.';
    if (res.score >= 90) {
      summaryText = 'Sản phẩm cực kỳ lý tưởng cho thời tiết hiện tại. Khuyên dùng!';
    } else if (res.score >= 70) {
      summaryText = 'Độ tương thích tốt. Sản phẩm hoạt động hiệu quả trong điều kiện này.';
    } else if (res.score >= 40) {
      summaryText = 'Độ tương thích vừa phải. Có thể sử dụng nhưng không chuyên dụng.';
    } else {
      summaryText = 'Không khuyến khích sử dụng sản phẩm này dưới điều kiện thời tiết hiện tại.';
    }

    // Tính toán % cho các thanh bar
    var tags = p.weatherTags || [];
    var sunny = 10, rain = 10, cold = 10;
    if (tags.indexOf('sunny') !== -1) {
      sunny = 95; rain = 10; cold = 10;
    } else if (tags.indexOf('rain') !== -1) {
      sunny = 10; rain = 95; cold = 20;
    } else if (tags.indexOf('cold') !== -1) {
      sunny = 10; rain = 20; cold = 95;
    } else if (tags.indexOf('all') !== -1) {
      sunny = 90; rain = 90; cold = 90;
    } else if (tags.indexOf('windy') !== -1) {
      sunny = 40; rain = 40; cold = 60;
    } else {
      sunny = 50; rain = 50; cold = 50;
    }

    var weatherDetails = res.weatherDetails || { temp: '--', humidity: '--' };
    var uvi = (w && w.uvi != null) ? w.uvi : '--';

    var html = 
      '<div class="weather-widget-top">' +
        '<div class="weather-widget-score-box" style="border-color: ' + res.color + '; background: ' + res.color + '0a;">' +
          '<span class="weather-widget-score-num" style="color: ' + res.color + ';">' + res.score + '</span>' +
          '<span class="weather-widget-score-max">/ 100</span>' +
        '</div>' +
        '<div class="weather-widget-badge-wrap">' +
          '<div class="weather-widget-title">Tương thích thời tiết</div>' +
          '<span class="weather-widget-badge" style="background: ' + res.color + ';">' + res.level + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="weather-widget-verdict">' +
        '<span>' + esc(res.verdict) + '</span>' +
      '</div>' +
      
      '<details class="weather-details-disclosure">' +
        '<summary class="weather-details-summary">Xem phân tích thời tiết chi tiết</summary>' +
        '<div class="weather-details-content">' +
          // 3 progress bars
          '<div class="comp-bar-item">' +
            '<div class="comp-bar-label"><span>☀️ Nắng nóng</span><strong>' + sunny + '%</strong></div>' +
            '<div class="comp-bar-track"><div class="comp-bar-fill sunny" style="width: ' + sunny + '%"></div></div>' +
          '</div>' +
          '<div class="comp-bar-item">' +
            '<div class="comp-bar-label"><span>🌧️ Mưa gió</span><strong>' + rain + '%</strong></div>' +
            '<div class="comp-bar-track"><div class="comp-bar-fill rain" style="width: ' + rain + '%"></div></div>' +
          '</div>' +
          '<div class="comp-bar-item">' +
            '<div class="comp-bar-label"><span>❄️ Mùa lạnh</span><strong>' + cold + '%</strong></div>' +
            '<div class="comp-bar-track"><div class="comp-bar-fill cold" style="width: ' + cold + '%"></div></div>' +
          '</div>' +
          
          (reasonsHtml ? 
            '<div style="border-top: 1px solid #e5e7eb; padding-top: 12px; margin-top: 4px;">' +
              '<ul class="weather-score-reasons">' + reasonsHtml + '</ul>' +
            '</div>' : '') +
          
          '<div style="border-top: 1px solid #e5e7eb; padding-top: 12px;">' +
            '<div class="why-grid-item" style="border: none; padding: 0; text-align: left; background: transparent; font-weight: 700; font-size: 11px; text-transform: uppercase; color: #6b7280; letter-spacing: 0.5px; margin-bottom: 8px;">Thông số hôm nay</div>' +
            '<div class="weather-score-why-grid">' +
              '<div class="why-grid-item"><div class="why-grid-val">' + weatherDetails.temp + '°C</div><div class="why-grid-lbl">Nhiệt độ</div></div>' +
              '<div class="why-grid-item"><div class="why-grid-val">' + weatherDetails.humidity + '%</div><div class="why-grid-lbl">Độ ẩm</div></div>' +
              '<div class="why-grid-item"><div class="why-grid-val">' + uvi + '</div><div class="why-grid-lbl">Chỉ số UV</div></div>' +
            '</div>' +
            '<div class="why-summary-text" style="border-left: 3px solid ' + res.color + '; background: ' + res.color + '06; padding: 10px; border-radius: 4px; font-size: 12.5px; color: #374151; margin-top: 12px;">' + esc(summaryText) + '</div>' +
            '<div id="percentileRankingWrapper"></div>' +
          '</div>' +
        '</div>' +
      '</details>';

    widget.innerHTML = html;

    // Percentile rank and related products logic
    try {
      var products = null;
      var memorySources = [
        global.allProducts,
        global.products,
        global.WS && global.WS.productsCache,
        global.relatedProducts,
        global.WS && global.WS.relatedProducts,
        window.allProducts,
        window.products,
        window.WS && window.WS.productsCache,
        window.relatedProducts,
        window.WS && window.WS.relatedProducts
      ];

      for (var i = 0; i < memorySources.length; i++) {
        var src = memorySources[i];
        if (src && Array.isArray(src) && src.length > 0) {
          products = src;
          break;
        }
      }

      if (!products) {
        var cachedProducts = sessionStorage.getItem('weatherclear_products_cache');
        if (cachedProducts) {
          products = JSON.parse(cachedProducts);
        }
      }

      if (products && products.length > 0) {
        calculateAndRenderPercentile(products, p, w, res.score);
        renderMoreCompatibleProducts(products, p, w, res.score);
      } else {
        var apiPromise = WS.getProducts({ limit: 100 });
        var timeoutPromise = new Promise(function (resolve, reject) {
          setTimeout(function () {
            reject(new Error('Timeout fetching products for percentile ranking'));
          }, 1500);
        });

        Promise.race([apiPromise, timeoutPromise])
          .then(function (allRes) {
            if (allRes && allRes.success && allRes.products && allRes.products.length > 0) {
              if (WS.saveProductsToCache) {
                WS.saveProductsToCache(allRes.products);
              }
              calculateAndRenderPercentile(allRes.products, p, w, res.score);
              renderMoreCompatibleProducts(allRes.products, p, w, res.score);
            }
          })
          .catch(function (err) {
            console.warn('[product.js] Failed to fetch products for percentile ranking:', err);
          });
      }
    } catch (e) {
      console.warn('[product.js] Percentile ranking calculation error:', e);
    }
  }

  function calculateAndRenderPercentile(products, currentProduct, w, currentScore) {
    if (!products || !products.length || !WS.calculateWeatherScore || !w) return;

    var allScores = products.map(function (item) {
      return WS.calculateWeatherScore(item, w).score;
    });

    allScores.sort(function (a, b) { return b - a; });

    var rankIndex = allScores.indexOf(currentScore);
    if (rankIndex === -1) return;

    var total = allScores.length;
    var rankCount = 0;
    for (var i = 0; i < allScores.length; i++) {
      if (allScores[i] >= currentScore) {
        rankCount++;
      } else {
        break;
      }
    }

    var topPercent = Math.round((rankCount / total) * 100);
    if (topPercent < 1) topPercent = 1;

    var wrapper = document.getElementById('percentileRankingWrapper');
    if (wrapper) {
      wrapper.innerHTML = '<div class="weather-score-percentile">\uD83C\uDFC5 Top ' + topPercent + '% sản phẩm phù hợp nhất hôm nay</div>';
    }
  }

  function renderMoreCompatibleProducts(products, currentProduct, w, currentScore) {
    if (!products || !products.length || !WS.calculateWeatherScore || !w) return;

    var panel = document.getElementById('productSuggestionsSection');
    if (!panel) return;

    var filtered = products
      .filter(function (item) {
        return item._id !== currentProduct._id;
      })
      .map(function (item) {
        var scoreRes = WS.calculateWeatherScore(item, w);
        return Object.assign({}, item, {
          weatherScoreInfo: scoreRes
        });
      })
      .filter(function (item) {
        return item.weatherScoreInfo.score > currentScore;
      });

    filtered.sort(function (a, b) {
      return b.weatherScoreInfo.score - a.weatherScoreInfo.score;
    });

    var top3 = filtered.slice(0, 3);

    if (!top3.length) {
      panel.style.display = 'none';
      return;
    }

    panel.style.display = 'block';

    var listHtml = top3.map(function (p) {
      var scoreRes = p.weatherScoreInfo;
      var price = p.salePrice || p.price;
      var imgSrc = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
      var displayPrice = WS.formatPrice ? WS.formatPrice(price) : price + '₫';

      var badgeClass = 'badge-poor';
      var levelLabel = 'Kém';
      if (scoreRes.score >= 90) {
        badgeClass = 'badge-excellent';
        levelLabel = 'Cực tốt';
      } else if (scoreRes.score >= 70) {
        badgeClass = 'badge-good';
        levelLabel = 'Tốt';
      } else if (scoreRes.score >= 40) {
        badgeClass = 'badge-fair';
        levelLabel = 'Khá';
      }

      return '<a href="' + WS.toAppPath('/pages/product.html?id=' + esc(p._id)) + '" class="suggestion-product-card">' +
        '<div class="suggestion-img-wrapper">' +
          (imgSrc 
            ? '<img src="' + esc(imgSrc) + '" alt="' + esc(p.name) + '" class="suggestion-product-img">'
            : '<div class="suggestion-product-img-placeholder">🛍️</div>') +
          '<span class="suggestion-badge ' + badgeClass + '">' + scoreRes.score + '% ' + levelLabel + '</span>' +
        '</div>' +
        '<div class="suggestion-product-info">' +
          '<h4 class="suggestion-product-name" title="' + esc(p.name) + '">' + esc(p.name) + '</h4>' +
          '<div class="suggestion-product-price">' + displayPrice + '</div>' +
        '</div>' +
      '</a>';
    }).join('');

    panel.innerHTML = 
      '<h3 class="suggestions-section-title">⭐ Sản phẩm phù hợp hơn hôm nay</h3>' +
      '<div class="suggestions-products-grid">' + listHtml + '</div>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

}(window));
