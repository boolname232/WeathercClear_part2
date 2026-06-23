(function () {
  'use strict';

  var FREE_SHIPPING_THRESHOLD = 300000;

  function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  // Timer logic variables
  var timerKey = 'cart_reservation_time';
  var duration = 600; // 10 minutes in seconds
  var savedTime = sessionStorage.getItem(timerKey);
  var now = Math.floor(Date.now() / 1000);
  var endTime;
  if (savedTime) {
    endTime = parseInt(savedTime, 10);
    if (endTime < now) {
      endTime = now + duration;
      sessionStorage.setItem(timerKey, endTime);
    }
  } else {
    endTime = now + duration;
    sessionStorage.setItem(timerKey, endTime);
  }

  function startTimer() {
    function updateTimer() {
      var current = Math.floor(Date.now() / 1000);
      var diff = endTime - current;
      if (diff <= 0) {
        endTime = current + duration;
        sessionStorage.setItem(timerKey, endTime);
        diff = duration;
      }
      var mins = Math.floor(diff / 60);
      var secs = diff % 60;
      var minsStr = mins < 10 ? '0' + mins : mins;
      var secsStr = secs < 10 ? '0' + secs : secs;
      var timerEl = document.getElementById('cartTimer');
      if (timerEl) {
        timerEl.textContent = minsStr + ':' + secsStr;
      }
    }
    updateTimer();
    setInterval(updateTimer, 1000);
  }

  // Live Activity Toast logic
  var names = ['Trần Tuấn', 'Nguyễn Hà', 'Lê Minh', 'Phạm Linh', 'Vũ Hoàng', 'Đỗ Trang', 'Hoàng Duy', 'Ngô Lan'];
  var locations = ['Hà Nội', 'TP. HCM', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ', 'Nha Trang', 'Huế', 'Quảng Ninh'];
  var products = [
    'Áo khoác gió mỏng nhẹ windbreaker',
    'Kem chống nắng thể thao nâng tone',
    'Kính râm thể thao chống tia UV',
    'Ô che mưa nắng chống tia cực tím',
    'Balo chống nước du lịch bụi',
    'Giày đi mưa chống trơn trượt'
  ];

  function showRandomNotification() {
    var toast = document.getElementById('liveActivityToast');
    if (!toast) return;

    var name = names[Math.floor(Math.random() * names.length)];
    var loc = locations[Math.floor(Math.random() * locations.length)];
    var prod = products[Math.floor(Math.random() * products.length)];
    var min = Math.floor(Math.random() * 5) + 1;

    toast.querySelector('.lat-title').innerHTML = '<strong>' + name + '</strong> (' + loc + ')';
    toast.querySelector('.lat-text').textContent = 'vừa đặt mua ' + prod + ' ' + min + ' phút trước';

    toast.classList.add('show');
    setTimeout(function () {
      toast.classList.remove('show');
    }, 5000);
  }

  function renderCart() {
    var cart = WS.getCart();
    var wrap = document.getElementById('cartContent');
    var sub  = document.getElementById('cartSubtitle');
    var countdownEl = document.getElementById('cartCountdownBanner');
    var shippingCardEl = document.getElementById('shippingProgressCard');
    var shippingTextEl = document.getElementById('shippingProgressText');
    var shippingBarEl = document.getElementById('shippingProgressBar');

    if (!cart || !cart.length) {
      sub.textContent = 'Chưa có sản phẩm nào';
      wrap.innerHTML =
        '<div class="cart-empty">' +
          '<div class="cart-empty-icon">🛒</div>' +
          '<div class="cart-empty-title">Giỏ hàng trống</div>' +
          '<div class="cart-empty-sub">Hãy khám phá cửa hàng và thêm sản phẩm yêu thích!</div>' +
          '<a href="' + WS.toAppPath('/pages/shop.html') + '">🛍️ Mua sắm ngay</a>' +
        '</div>';
      if (countdownEl) countdownEl.style.display = 'none';
      if (shippingCardEl) shippingCardEl.style.display = 'none';
      return;
    }

    sub.textContent = cart.length + ' sản phẩm trong giỏ hàng';

    var subtotal = WS.getCartTotal();
    var shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 30000;
    var total    = subtotal + shippingFee;

    // Show banners
    if (countdownEl) countdownEl.style.display = 'flex';
    if (shippingCardEl) {
      shippingCardEl.style.display = 'block';
      var needed = FREE_SHIPPING_THRESHOLD - subtotal;
      var progress = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);
      if (needed > 0) {
        shippingTextEl.innerHTML = '🚚 Mua thêm <strong style="color:var(--primary);">' + WS.formatPrice(needed) + '</strong> để nhận <strong>FREESHIP</strong> toàn quốc!';
      } else {
        shippingTextEl.innerHTML = '🎉 Chúc mừng! Đơn hàng của bạn đã đủ điều kiện nhận <strong>FREESHIP</strong> toàn quốc!';
      }
      shippingBarEl.style.width = progress + '%';
    }

    var itemsHtml = cart.map(function (item) {
      var price    = item.salePrice || item.price;
      var itemTotal = price * item.quantity;
      var imgHtml  = item.image
        ? '<img src="' + esc(item.image) + '" alt="' + esc(item.name) + '">'
        : '🛍️';

      // Random viewer count for each product to create busy/fomo vibe
      var viewCount = Math.floor(Math.random() * 15) + 6;

      return '<div class="cart-item" data-id="' + item._id + '">'
        + '<div class="cart-item-img">' + imgHtml + '</div>'
        + '<div class="cart-item-info">'
          + '<div class="cart-item-name">' + esc(item.name) + '</div>'
          + '<div class="cart-item-price">'
            + '<span class="sale-price">' + WS.formatPrice(price) + '</span>'
            + (item.salePrice && item.salePrice < item.price
              ? '<span class="orig-price">' + WS.formatPrice(item.price) + '</span>'
              : '')
          + '</div>'
          + '<div style="display:flex; align-items:center; gap:16px; margin-top:8px;">'
            + '<div class="qty-controls">'
              + '<button class="qty-btn" data-action="minus" data-id="' + item._id + '"' + (item.quantity <= 1 ? ' disabled' : '') + '>−</button>'
              + '<span class="qty-value">' + item.quantity + '</span>'
              + '<button class="qty-btn" data-action="plus" data-id="' + item._id + '">+</button>'
            + '</div>'
            + '<span style="font-size:11px; color:#c2410c; background:rgba(249,115,22,0.08); padding:3px 8px; border-radius:12px; font-weight:500;">🔥 ' + viewCount + ' người đang xem</span>'
          + '</div>'
        + '</div>'
        + '<div class="cart-item-subtotal">' + WS.formatPrice(itemTotal) + '</div>'
        + '<button class="cart-item-remove" data-id="' + item._id + '" title="Xóa">✕</button>'
      + '</div>';
    }).join('');

    // FOMO indicators
    var activeBuyers = Math.floor(Math.random() * 30) + 20;

    var summaryHtml =
      '<div class="cart-summary">'
        + '<h3>Tóm tắt đơn hàng</h3>'
        + '<div class="summary-row"><span class="label">Tạm tính (' + WS.getCartCount() + ' sản phẩm)</span><span class="value">' + WS.formatPrice(subtotal) + '</span></div>'
        + '<div class="summary-row shipping"><span class="label">Phí vận chuyển</span><span class="value">' + (shippingFee === 0 ? 'Miễn phí' : WS.formatPrice(shippingFee)) + '</span></div>'
        + '<div class="summary-divider"></div>'
        + '<div class="summary-total"><span class="label">Tổng cộng</span><span class="value">' + WS.formatPrice(total) + '</span></div>'
        + '<a href="' + WS.toAppPath('/pages/checkout.html') + '" class="btn-checkout">Tiến hành thanh toán</a>'
        + '<a href="' + WS.toAppPath('/pages/shop.html') + '" class="btn-continue">← Tiếp tục mua sắm</a>'
        
        + '<div class="summary-fomo-activity">'
          + '<div class="fomo-viewers">🔥 <strong>' + activeBuyers + ' người</strong> khác cũng đang có sản phẩm này trong giỏ hàng.</div>'
          + '<div class="fomo-views">⚡ Chỉ còn <strong>vài sản phẩm cuối cùng</strong> trong kho!</div>'
        + '</div>'
        + '<div class="summary-assurances">'
          + '<div class="assurance-item">🛡️ <strong>Thanh toán bảo mật SSL</strong></div>'
          + '<div class="assurance-item">✓ <strong>Đổi trả miễn phí trong 7 ngày</strong></div>'
          + '<div class="assurance-item">⚡ <strong>Giao hàng siêu tốc toàn quốc</strong></div>'
        + '</div>'
      + '</div>';

    wrap.innerHTML =
      '<div class="cart-layout">'
        + '<div class="cart-items">' + itemsHtml + '</div>'
        + summaryHtml
      + '</div>';

    // Bind events
    wrap.querySelectorAll('.qty-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id     = btn.getAttribute('data-id');
        var action = btn.getAttribute('data-action');
        var cart   = WS.getCart();
        for (var i = 0; i < cart.length; i++) {
          if (cart[i]._id === id) {
            var newQty = action === 'plus' ? cart[i].quantity + 1 : cart[i].quantity - 1;
            WS.updateCartItemQty(id, newQty);
            break;
          }
        }
        renderCart();
      });
    });

    wrap.querySelectorAll('.cart-item-remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        WS.removeFromCart(btn.getAttribute('data-id'));
        renderCart();
      });
    });
  }

  function loadCartWeatherContext() {
    var city = WS.getLastCity();
    if (!city) return;

    Promise.all([
      WS.getCurrentWeather({ city: city }).catch(function(err) {
        console.error('[cart.js] getCurrentWeather error:', err);
        return null;
      }),
      WS.getWeatherSuggestions({ city: city }).catch(function(err) {
        console.error('[cart.js] getWeatherSuggestions error:', err);
        return null;
      })
    ])
    .then(function (results) {
      var wRes = results[0];
      var sRes = results[1];

      // Handle Banner
      var bannerEl = document.getElementById('cartWeatherBanner');
      if (bannerEl) {
        if (wRes && wRes.success && wRes.weather) {
          var w = wRes.weather;
          var id = w.weatherId || 800;
          var uv = w.uvi || 0;
          var temp = w.temp || 25;

          var tag = 'all';
          if (id >= 200 && id < 600) tag = 'rain';
          else if (id >= 600 && id < 700) tag = 'cold';
          else if (temp <= 18) tag = 'cold';
          else if (id === 800 || uv >= 6 || temp >= 32) tag = 'sunny';

          var messages = {
            sunny: '☀️ UV rất cao hôm nay. Đừng quên các sản phẩm chống nắng.',
            rain: '🌧️ Có khả năng mưa trong ngày. Hãy chuẩn bị các vật dụng chống nước.',
            cold: '❄️ Thời tiết lạnh hơn bình thường. Cân nhắc các sản phẩm giữ nhiệt.',
            all: '🌀 Thời tiết hôm nay ôn hòa. Chúc bạn một ngày mua sắm vui vẻ!'
          };

          var msg = messages[tag] || messages.all;
          var icon = tag === 'sunny' ? '☀️' : tag === 'rain' ? '🌧️' : tag === 'cold' ? '❄️' : '🌤️';

          bannerEl.innerHTML = 
            '<div class="weather-alert-bar">' +
              '<span class="wab-icon">' + icon + '</span>' +
              '<span class="wab-text">' + esc(msg) + '</span>' +
            '</div>';
          bannerEl.style.display = 'block';
        } else {
          bannerEl.style.display = 'none';
        }
      }

      // Handle Suggestions
      var suggestionsSection = document.getElementById('cartSuggestionsSection');
      var gridEl = document.getElementById('cartSuggestionsGrid');
      if (suggestionsSection && gridEl) {
        if (sRes && sRes.success && sRes.suggestedProducts && sRes.suggestedProducts.length > 0) {
          var cartItems = WS.getCart() || [];
          var cartIds = cartItems.map(function (item) { return item._id; });

          // Filter out products already in cart
          var filtered = sRes.suggestedProducts.filter(function (p) {
            return cartIds.indexOf(p._id) === -1;
          });

          // Limit to maximum 3 products
          var displayProds = filtered.slice(0, 3);

          if (displayProds.length > 0) {
            gridEl.innerHTML = displayProds.map(function (p) {
              var price = p.salePrice || p.price;
              var originalPrice = p.price;
              var discount = (p.salePrice && p.salePrice < p.price)
                ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
              var imgSrc = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
              var catName = p.category && p.category.name ? p.category.name : '';
              
              var badgeHtml = discount ? '<span class="ob-badge-discount">-' + discount + '%</span>' : '';
              
              var ratingVal = p.ratings && p.ratings.avg ? p.ratings.avg : 5;
              var starsHtml = '';
              for (var s = 1; s <= 5; s++) {
                starsHtml += s <= Math.round(ratingVal) ? '★' : '☆';
              }
              
              var stockOut = p.stock <= 0;
              var stockLow = p.stock > 0 && p.stock <= 5;
              var stockHtml = '';
              if (stockOut) {
                stockHtml = '<div class="ob-stock-low" style="color: var(--danger);">❌ Hết hàng</div>';
              } else if (stockLow) {
                stockHtml = '<div class="ob-stock-low">⚠️ Chỉ còn ' + p.stock + '</div>';
              } else {
                stockHtml = '<div class="ob-stock-normal">✓ Sẵn có</div>';
              }

              return '<a href="' + WS.toAppPath('/pages/product.html?id=' + p._id) + '" class="ob-card">'
                + badgeHtml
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

            // Bind Quick Add and Buy Now click handlers
            gridEl.querySelectorAll('.ob-quick-add').forEach(function (btn) {
              btn.addEventListener('click', function (e) {
                e.preventDefault(); e.stopPropagation();
                var id = btn.getAttribute('data-id');
                var prod = displayProds.find(function (x) { return x._id === id; });
                if (prod) {
                  WS.addToCart(prod, 1);
                  renderCart();
                  loadCartWeatherContext();
                }
              });
            });

            gridEl.querySelectorAll('.ob-buy-now').forEach(function (btn) {
              btn.addEventListener('click', function (e) {
                e.preventDefault(); e.stopPropagation();
                var id = btn.getAttribute('data-id');
                var prod = displayProds.find(function (x) { return x._id === id; });
                if (prod) {
                  WS.addToCart(prod, 1);
                  window.location.href = WS.toAppPath('/pages/checkout.html');
                }
              });
            });

            suggestionsSection.style.display = 'block';
          } else {
            suggestionsSection.style.display = 'none';
          }
        } else {
          suggestionsSection.style.display = 'none';
        }
      }
    })
    .catch(function (err) {
      console.error('[cart.js] loadCartWeatherContext critical error:', err);
      var bannerEl = document.getElementById('cartWeatherBanner');
      if (bannerEl) bannerEl.style.display = 'none';
      var suggestionsSection = document.getElementById('cartSuggestionsSection');
      if (suggestionsSection) suggestionsSection.style.display = 'none';
    });
  }

  // Listen for cart updates from other tabs / components
  window.addEventListener('cartUpdated', function () {
    renderCart();
    loadCartWeatherContext();
  });

  // Initial render
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      renderCart();
      loadCartWeatherContext();
      startTimer();
      setTimeout(showRandomNotification, 3000);
      setInterval(showRandomNotification, 20000);
    });
  } else {
    renderCart();
    loadCartWeatherContext();
    startTimer();
    setTimeout(showRandomNotification, 3000);
    setInterval(showRandomNotification, 20000);
  }
}());
