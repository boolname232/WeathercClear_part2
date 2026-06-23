/**
 * helpers.js — Core utilities
 * IIFE. Requires storage.js loaded first.
 * Fix: removed getRelativePath() entirely — all URLs now use absolute /paths
 */
(function (global) {
  'use strict';

  var API_BASE = 'https://weather-clear-backend.onrender.com/api';

  // ── Subdirectory base path helper ────────────────────────────
  function getBasePath() {
    var path = global.location.pathname;
    var index = path.indexOf('/pages/');
    if (index !== -1) return path.substring(0, index);
    index = path.indexOf('/admin/');
    if (index !== -1) return path.substring(0, index);
    index = path.indexOf('/components/');
    if (index !== -1) return path.substring(0, index);
    
    if (path.endsWith('/index.html')) {
      return path.substring(0, path.length - 11);
    }
    if (path.endsWith('index.html')) {
      return path.substring(0, path.length - 10);
    }
    
    if (path.endsWith('/')) {
      return path === '/' ? '' : path.substring(0, path.length - 1);
    }
    
    if (path.endsWith('.html')) {
      var lastSlash = path.lastIndexOf('/');
      return lastSlash !== -1 ? path.substring(0, lastSlash) : '';
    }
    
    return path === '/' ? '' : path;
  }

  var basePath = getBasePath();

  function toAppPath(path) {
    if (path.startsWith('/')) {
      if (basePath && path.indexOf(basePath) === 0) {
        return path;
      }
      return basePath + path;
    }
    return path;
  }

  // ── Safe fetchJSON ───────────────────────────────────────────
  // Checks WS.getToken exists before reading token (Fix 1)
  function fetchJSON(url, options) {
    options = options || {};
    var token = (global.WS && global.WS.getToken) ? global.WS.getToken() : localStorage.getItem('ws_token');

    var headers = {};
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) headers['Authorization'] = 'Bearer ' + token;
    if (options.headers) {
      Object.keys(options.headers).forEach(function (k) { headers[k] = options.headers[k]; });
    }

    var config = Object.assign({}, options, { headers: headers });

    return fetch(url, config)
      .catch(function () {
        throw new Error('Không thể kết nối máy chủ. Kiểm tra backend đang chạy tại ' + API_BASE);
      })
      .then(function (res) {
        if (res.status === 204) return { success: true };
        return res.json().catch(function () {
          throw new Error('Server trả về dữ liệu không hợp lệ.');
        }).then(function (data) {
          if (res.status === 401) {
            // Nếu là request login thì ném lỗi sai thông tin chứ không logout/redirect
            if (url.indexOf('/auth/login') !== -1) {
              throw new Error(data.message || 'Email hoặc mật khẩu không chính xác.');
            }
            localStorage.removeItem('ws_token');
            localStorage.removeItem('ws_user');
            // Absolute redirect — Fix 2: no more /pages/pages/ bug
            if (global.location.pathname.indexOf('login') === -1) {
              global.location.href = toAppPath('/pages/login.html');
            }
            return null;
          }
          if (!res.ok) throw new Error(data.message || 'Lỗi ' + res.status);
          return data;
        });
      });
  }

  // ── Formatters ───────────────────────────────────────────────
  function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN').format(price || 0) + '₫';
  }
  function formatDate(s) {
    return new Intl.DateTimeFormat('vi-VN', { day:'2-digit', month:'2-digit', year:'numeric' }).format(new Date(s));
  }
  function formatDateTime(s) {
    return new Intl.DateTimeFormat('vi-VN', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }).format(new Date(s));
  }

  // ── Weather emoji ────────────────────────────────────────────
  function getWeatherEmoji(id) {
    if (!id) return '🌡️';
    if (id >= 200 && id < 300) return '⛈️';
    if (id >= 300 && id < 400) return '🌦️';
    if (id >= 500 && id < 600) return '🌧️';
    if (id >= 600 && id < 700) return '❄️';
    if (id >= 700 && id < 800) return '🌫️';
    if (id === 800)             return '☀️';
    if (id === 801)             return '🌤️';
    if (id <= 804)              return '⛅';
    return '🌡️';
  }

  function getDayName(dateStr, short) {
    var days = short
      ? ['CN','T2','T3','T4','T5','T6','T7']
      : ['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
    return days[new Date(dateStr).getDay()];
  }

  // ── Debounce ─────────────────────────────────────────────────
  function debounce(fn, delay) {
    delay = delay || 300;
    var timer;
    return function () {
      var a = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, a); }, delay);
    };
  }

  // ── Toast ────────────────────────────────────────────────────
  function toast(msg, type) {
    type = type || 'success';
    var colors = { success:'#4ade80', error:'#f87171', info:'#38bdf8', warning:'#fbbf24' };
    var c = colors[type] || colors.success;
    var old = document.getElementById('ws-toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'ws-toast';
    el.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;'
      + 'background:rgba(6,13,26,.97);border:1px solid ' + c + '33;border-left:3px solid ' + c + ';'
      + 'border-radius:10px;padding:13px 18px;font-family:\'Be Vietnam Pro\',sans-serif;'
      + 'font-size:13px;font-weight:500;color:#eef4ff;box-shadow:0 8px 24px rgba(0,0,0,.5);'
      + 'max-width:320px;line-height:1.5;transition:opacity .3s ease;opacity:1';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      setTimeout(function () { if (el.parentNode) el.remove(); }, 300);
    }, 3000);
  }

  // ── Cart ─────────────────────────────────────────────────────
  function getCart() {
    try { return JSON.parse(localStorage.getItem('ws_cart') || '[]'); } catch(e) { return []; }
  }
  function saveCart(cart) {
    localStorage.setItem('ws_cart', JSON.stringify(cart));
    var ev = new CustomEvent('cartUpdated', { detail: { cart: cart } });
    global.dispatchEvent(ev);
    document.dispatchEvent(ev);
  }
  function resolveImgSrc(src) {
    if (!src) return '';
    if (src.startsWith('/uploads/')) {
      return API_BASE.replace('/api', '') + src;
    }
    return src;
  }

  function addToCart(product, qty) {
    var token = (global.WS && global.WS.getToken) ? global.WS.getToken() : localStorage.getItem('ws_token');
    if (!token) {
      toast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!', 'error');
      setTimeout(function () {
        global.location.href = toAppPath('/pages/login.html');
      }, 1500);
      return;
    }
    qty = qty || 1;
    var cart = getCart();
    var found = false;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i]._id === product._id) { cart[i].quantity += qty; found = true; break; }
    }
    if (!found) cart.push({
      _id: product._id, name: product.name,
      price: product.price, salePrice: product.salePrice || null,
      image: (product.images && product.images[0]) ? resolveImgSrc(product.images[0]) : '',
      stock: product.stock || 0, quantity: qty,
    });
    saveCart(cart);
    toast('Đã thêm "' + product.name + '" vào giỏ hàng 🛒');
  }
  function removeFromCart(id)   { saveCart(getCart().filter(function(i){return i._id!==id;})); }
  function updateCartItemQty(id, qty) {
    var cart = getCart();
    for (var i = 0; i < cart.length; i++) {
      if (cart[i]._id === id) { if (qty<=0) cart.splice(i,1); else cart[i].quantity=qty; break; }
    }
    saveCart(cart);
  }
  function getCartCount() { return getCart().reduce(function(s,i){return s+i.quantity;},0); }
  function getCartTotal() { return getCart().reduce(function(s,i){return s+(i.salePrice||i.price)*i.quantity;},0); }
  function clearCart()    { localStorage.removeItem('ws_cart'); saveCart([]); }

  function saveProductsToCache(products) {
    if (!products) return;
    var list = Array.isArray(products) ? products : [products];
    if (!list.length) return;
    try {
      var cached = sessionStorage.getItem('weatherclear_products_cache');
      var existing = cached ? JSON.parse(cached) : [];
      var map = {};
      existing.forEach(function (p) { if (p && p._id) map[p._id] = p; });
      list.forEach(function (p) { if (p && p._id) map[p._id] = p; });
      var merged = Object.keys(map).map(function (k) { return map[k]; });
      sessionStorage.setItem('weatherclear_products_cache', JSON.stringify(merged));
    } catch (e) {
      console.warn('[helpers.js] Failed to save products to sessionStorage cache:', e);
    }
  }

  // ── Admin Theme Initializer ─────────────────────────────────
  function initAdminTheme() {
    var theme = localStorage.getItem('admin-theme') || 'light';
    if (theme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
    
    // Bind toggle button if exists
    var btn = document.getElementById('sidebarThemeToggle');
    if (btn) {
      updateToggleUI(theme === 'dark');
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        var isDark = document.body.classList.toggle('dark-theme');
        localStorage.setItem('admin-theme', isDark ? 'dark' : 'light');
        updateToggleUI(isDark);
      });
    }
  }

  function updateToggleUI(isDark) {
    var icon = document.getElementById('themeToggleIcon');
    var text = document.getElementById('themeToggleText');
    if (icon) icon.textContent = isDark ? '☀️' : '🌙';
    if (text) text.textContent = isDark ? 'Chế độ sáng' : 'Chế độ tối';
  }

  // Auto initialize theme on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', function() {
    if (global.location.pathname.indexOf('/admin/') !== -1) {
      initAdminTheme();
    }
  });

  // ── Expose ───────────────────────────────────────────────────
  global.WS = global.WS || {};
  Object.assign(global.WS, {
    basePath: basePath,
    toAppPath: toAppPath,
    resolveImgSrc: resolveImgSrc,
    API_BASE: API_BASE,
    fetchJSON: fetchJSON,
    formatPrice: formatPrice,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    getWeatherEmoji: getWeatherEmoji,
    getDayName: getDayName,
    debounce: debounce,
    toast: toast,
    getCart: getCart,
    saveCart: saveCart,
    addToCart: addToCart,
    removeFromCart: removeFromCart,
    updateCartItemQty: updateCartItemQty,
    getCartCount: getCartCount,
    getCartTotal: getCartTotal,
    clearCart: clearCart,
    saveProductsToCache: saveProductsToCache,
    initAdminTheme: initAdminTheme,
  });

}(window));
