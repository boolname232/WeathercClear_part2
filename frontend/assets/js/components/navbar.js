/**
 * navbar.js — All paths now ABSOLUTE (/pages/...) — Fix 2
 * initAuthState() is re-callable — Fix login sync
 * Real search API + local fallback — Fix 6
 */
(function (global) {
  'use strict';

  // ── ABSOLUTE paths — no more /pages/pages/ bug ───────────────
  var PATHS = {
    home:     global.WS && global.WS.toAppPath ? global.WS.toAppPath('/index.html') : '/index.html',
    login:    global.WS && global.WS.toAppPath ? global.WS.toAppPath('/pages/login.html') : '/pages/login.html',
    register: global.WS && global.WS.toAppPath ? global.WS.toAppPath('/pages/register.html') : '/pages/register.html',
    cart:     global.WS && global.WS.toAppPath ? global.WS.toAppPath('/pages/cart.html') : '/pages/cart.html',
    orders:   global.WS && global.WS.toAppPath ? global.WS.toAppPath('/pages/orders.html') : '/pages/orders.html',
    profile:  global.WS && global.WS.toAppPath ? global.WS.toAppPath('/pages/profile.html') : '/pages/profile.html',
    admin:    global.WS && global.WS.toAppPath ? global.WS.toAppPath('/admin/dashboard.html') : '/admin/dashboard.html',
    community: global.WS && global.WS.toAppPath ? global.WS.toAppPath('/pages/community.html') : '/pages/community.html',
  };

  var LOCAL_CITIES = [
    {name:'Hà Nội',region:'Thủ đô',country:'VN'},
    {name:'Hồ Chí Minh',region:'TP. HCM',country:'VN'},
    {name:'Hải Phòng',region:'Thành phố',country:'VN'},
    {name:'Đà Nẵng',region:'Thành phố',country:'VN'},
    {name:'Cần Thơ',region:'Thành phố',country:'VN'},
    {name:'Quần đảo Hoàng Sa',region:'Đà Nẵng',country:'VN'},
    {name:'Quần đảo Trường Sa',region:'Khánh Hòa',country:'VN'},
    {name:'Hà Giang',region:'Tỉnh',country:'VN'},
    {name:'Cao Bằng',region:'Tỉnh',country:'VN'},
    {name:'Bắc Kạn',region:'Tỉnh',country:'VN'},
    {name:'Tuyên Quang',region:'Tỉnh',country:'VN'},
    {name:'Lào Cai',region:'Tỉnh',country:'VN'},
    {name:'Điện Biên',region:'Tỉnh',country:'VN'},
    {name:'Lai Châu',region:'Tỉnh',country:'VN'},
    {name:'Sơn La',region:'Tỉnh',country:'VN'},
    {name:'Yên Bái',region:'Tỉnh',country:'VN'},
    {name:'Hòa Bình',region:'Tỉnh',country:'VN'},
    {name:'Thái Nguyên',region:'Tỉnh',country:'VN'},
    {name:'Lạng Sơn',region:'Tỉnh',country:'VN'},
    {name:'Quảng Ninh',region:'Tỉnh',country:'VN'},
    {name:'Bắc Giang',region:'Tỉnh',country:'VN'},
    {name:'Phú Thọ',region:'Tỉnh',country:'VN'},
    {name:'Vĩnh Phúc',region:'Tỉnh',country:'VN'},
    {name:'Bắc Ninh',region:'Tỉnh',country:'VN'},
    {name:'Hải Dương',region:'Tỉnh',country:'VN'},
    {name:'Hưng Yên',region:'Tỉnh',country:'VN'},
    {name:'Thái Bình',region:'Tỉnh',country:'VN'},
    {name:'Hà Nam',region:'Tỉnh',country:'VN'},
    {name:'Nam Định',region:'Tỉnh',country:'VN'},
    {name:'Ninh Bình',region:'Tỉnh',country:'VN'},
    {name:'Thanh Hóa',region:'Tỉnh',country:'VN'},
    {name:'Nghệ An',region:'Tỉnh',country:'VN'},
    {name:'Hà Tĩnh',region:'Tỉnh',country:'VN'},
    {name:'Quảng Bình',region:'Tỉnh',country:'VN'},
    {name:'Quảng Trị',region:'Tỉnh',country:'VN'},
    {name:'Thừa Thiên Huế',region:'Tỉnh',country:'VN'},
    {name:'Quảng Nam',region:'Tỉnh',country:'VN'},
    {name:'Quảng Ngãi',region:'Tỉnh',country:'VN'},
    {name:'Bình Định',region:'Tỉnh',country:'VN'},
    {name:'Phú Yên',region:'Tỉnh',country:'VN'},
    {name:'Khánh Hòa',region:'Tỉnh',country:'VN'},
    {name:'Ninh Thuận',region:'Tỉnh',country:'VN'},
    {name:'Bình Thuận',region:'Tỉnh',country:'VN'},
    {name:'Kon Tum',region:'Tỉnh',country:'VN'},
    {name:'Gia Lai',region:'Tỉnh',country:'VN'},
    {name:'Đắk Lắk',region:'Tỉnh',country:'VN'},
    {name:'Đắk Nông',region:'Tỉnh',country:'VN'},
    {name:'Lâm Đồng',region:'Tỉnh',country:'VN'},
    {name:'Bình Phước',region:'Tỉnh',country:'VN'},
    {name:'Tây Ninh',region:'Tỉnh',country:'VN'},
    {name:'Bình Dương',region:'Tỉnh',country:'VN'},
    {name:'Đồng Nai',region:'Tỉnh',country:'VN'},
    {name:'Bà Rịa - Vũng Tàu',region:'Tỉnh',country:'VN'},
    {name:'Long An',region:'Tỉnh',country:'VN'},
    {name:'Tiền Giang',region:'Tỉnh',country:'VN'},
    {name:'Bến Tre',region:'Tỉnh',country:'VN'},
    {name:'Trà Vinh',region:'Tỉnh',country:'VN'},
    {name:'Vĩnh Long',region:'Tỉnh',country:'VN'},
    {name:'Đồng Tháp',region:'Tỉnh',country:'VN'},
    {name:'An Giang',region:'Tỉnh',country:'VN'},
    {name:'Kiên Giang',region:'Tỉnh',country:'VN'},
    {name:'Hậu Giang',region:'Tỉnh',country:'VN'},
    {name:'Sóc Trăng',region:'Tỉnh',country:'VN'},
    {name:'Bạc Liêu',region:'Tỉnh',country:'VN'},
    {name:'Cà Mau',region:'Tỉnh',country:'VN'},
    {name:'Đà Lạt',region:'Thành phố',country:'VN'},
    {name:'Nha Trang',region:'Thành phố',country:'VN'},
    {name:'Vũng Tàu',region:'Thành phố',country:'VN'},
    {name:'Quy Nhơn',region:'Thành phố',country:'VN'},
    {name:'Huế',region:'Thành phố',country:'VN'},
    {name:'Phan Thiết',region:'Thành phố',country:'VN'},
    {name:'Mỹ Tho',region:'Thành phố',country:'VN'},
    {name:'Tuy Hòa',region:'Thành phố',country:'VN'},
    {name:'Pleiku',region:'Thành phố',country:'VN'},
    {name:'Buôn Ma Thuột',region:'Thành phố',country:'VN'},
  ];

  var searchTimer  = null;
  var userMenuOpen = false;
  var apiCache     = {}; // Caching API geocoding responses

  function WS(fn) {
    return global.WS && typeof global.WS[fn] === 'function'
      ? global.WS[fn].apply(null, Array.prototype.slice.call(arguments, 1)) : null;
  }
  function getToken() { return localStorage.getItem('ws_token'); }
  function getUser()  { try { return JSON.parse(localStorage.getItem('ws_user')||'null'); } catch(e){ return null; } }
  function esc(s)     { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  // ════════════════════════════════════════════════════════════
  function fixNavbarLinks() {
    var wsObj = global.WS;
    if (!wsObj || typeof wsObj.toAppPath !== 'function') return;
    document.querySelectorAll('a').forEach(function (el) {
      var href = el.getAttribute('href');
      if (href) {
        if (href.indexOf('forecast.html') !== -1) {
          var newHref = '/index.html';
          if (href.indexOf('#hourly') !== -1) {
            newHref += '#hourly';
          } else if (href.indexOf('#weekly') !== -1) {
            newHref += '#homeWeeklyList';
          } else if (href.indexOf('#aqi') !== -1 || href.indexOf('#conditions') !== -1) {
            newHref += '#conditions';
          } else {
            newHref += '#detailed-forecast';
          }
          el.setAttribute('href', wsObj.toAppPath(newHref));
        } else if (href.startsWith('/') && !href.startsWith('//')) {
          el.setAttribute('href', wsObj.toAppPath(href));
        }
      }
    });
  }

  function initNavbar() {
    fixNavbarLinks();
    initScrollEffect();
    initMobileMenu();
    initSearch();      // Fix 6: full autocomplete
    initAuthState();   // Fix login sync
    initCartBadge();
    highlightActivePage();
  }

  // Re-expose so login page can call after setAuth
  global.WS = global.WS || {};
  global.WS.refreshNavAuth = initAuthState;

  // ── Scroll ───────────────────────────────────────────────────
  function initScrollEffect() {
    var nav = document.querySelector('.navbar');
    if (!nav) return;
    global.addEventListener('scroll', function () {
      nav.classList.toggle('scrolled', global.scrollY > 20);
    }, { passive: true });
  }

  // ── Mobile menu ──────────────────────────────────────────────
  function initMobileMenu() {
    var toggle = document.getElementById('mobileToggle');
    var menu   = document.getElementById('mobileMenu');
    if (!toggle || !menu) return;
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.classList.toggle('open');
      toggle.textContent = open ? '✕' : '☰';
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target) && !toggle.contains(e.target)) {
        menu.classList.remove('open');
        toggle.textContent = '☰';
      }
    });
  }

  // ── Search — Fix 6: real autocomplete ───────────────────────
  function initSearch() {
    var input = document.getElementById('navSearchInput');
    var acBox = document.getElementById('navAutocomplete');
    var icon  = document.getElementById('navSearchIcon');
    if (!input || !acBox) return;

    // Debounced input handler
    input.addEventListener('input', function () {
      var q = input.value.trim();
      if (icon) icon.textContent = q ? '⌛' : '🔍';
      clearTimeout(searchTimer);
      if (!q) { hideAC(acBox); return; }
      searchTimer = setTimeout(function () { doSearch(q, acBox, icon); }, 260);
    });

    input.addEventListener('focus', function () {
      var q = input.value.trim();
      if (q) doSearch(q, acBox, icon);
    });

    input.addEventListener('blur', function () {
      setTimeout(function () { hideAC(acBox); }, 200);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var focused = acBox.querySelector('.ac-item.focused') || acBox.querySelector('.ac-item');
        if (focused) { focused.dispatchEvent(new MouseEvent('mousedown', {bubbles:true})); return; }
        var v = input.value.trim();
        if (v) selectCity(v, input, acBox);
        return;
      }
      if (e.key === 'Escape') { input.value=''; hideAC(acBox); if(icon)icon.textContent='🔍'; input.blur(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        navigateAC(acBox, e.key === 'ArrowDown' ? 1 : -1, input);
      }
    });
  }

  function doSearch(query, acBox, icon) {
    var q = query.trim();
    if (!q || q.length < 2) {
      hideAC(acBox);
      return;
    }

    // 1. Get local VN matches first
    var localMatches = filterLocal(q);

    // 2. Check cache
    if (apiCache[q]) {
      if (icon) icon.textContent = '🔍';
      combineAndRender(localMatches, apiCache[q], acBox);
      return;
    }

    // 3. Fallback to API if not cached
    var wsObj = global.WS;
    if (wsObj && wsObj.searchCities) {
      wsObj.searchCities(q)
        .then(function (res) {
          if (icon) icon.textContent = '🔍';
          var apiCities = (res && res.cities) ? res.cities : [];
          apiCache[q] = apiCities; // Save in cache
          combineAndRender(localMatches, apiCities, acBox);
        })
        .catch(function () {
          if (icon) icon.textContent = '🔍';
          combineAndRender(localMatches, [], acBox);
        });
    } else {
      if (icon) icon.textContent = '🔍';
      combineAndRender(localMatches, [], acBox);
    }
  }

  function filterLocal(q) {
    var norm = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g, 'd');
    
    var starts = [];
    var contains = [];
    
    LOCAL_CITIES.forEach(function (c) {
      var nameNorm = c.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g, 'd');
      if (nameNorm.indexOf(norm) === 0) {
        starts.push(c);
      } else if (nameNorm.indexOf(norm) > 0) {
        contains.push(c);
      }
    });
    
    return starts.concat(contains);
  }

  function combineAndRender(local, api, acBox) {
    var seen = {};
    var merged = [];
    
    local.forEach(function (c) {
      var key = c.name.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        merged.push(c);
      }
    });
    
    api.forEach(function (c) {
      var key = c.name.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        merged.push({
          name: c.name,
          region: c.state || '',
          country: c.country
        });
      }
    });
    
    renderAC(merged.slice(0, 8), acBox);
  }

  function renderAC(cities, acBox) {
    if (!cities || !cities.length) { hideAC(acBox); return; }
    acBox.innerHTML = '<div class="ac-header">Thành phố</div>' +
      cities.map(function (c) {
        var reg = c.region || c.state || '';
        return '<div class="ac-item" data-city="' + esc(c.name) + '">'
          + '<span class="ac-pin">📍</span>'
          + '<span class="ac-name">' + esc(c.name) + '</span>'
          + '<span class="ac-region">' + (reg ? esc(reg)+' · ' : '') + esc(c.country) + '</span>'
          + '</div>';
      }).join('');
    acBox.querySelectorAll('.ac-item').forEach(function (item) {
      item.addEventListener('mousedown', function (e) {
        e.preventDefault();
        var inp = document.getElementById('navSearchInput');
        selectCity(item.getAttribute('data-city'), inp, acBox);
      });
    });
    acBox.classList.add('show');
  }

  function hideAC(acBox) { if (acBox) acBox.classList.remove('show'); }

  function selectCity(name, input, acBox) {
    if (input) input.value = name;
    hideAC(acBox);
    if (global.WS && global.WS.setLastCity) global.WS.setLastCity(name);
    
    var homePath = global.WS && global.WS.toAppPath ? global.WS.toAppPath('/index.html') : '/index.html';
    global.location.href = homePath + '?city=' + encodeURIComponent(name) + '#detailed-forecast';
  }

  function navigateAC(acBox, dir, input) {
    var items = Array.prototype.slice.call(acBox.querySelectorAll('.ac-item'));
    if (!items.length) return;
    var cur = acBox.querySelector('.ac-item.focused');
    var idx = cur ? items.indexOf(cur) : -1;
    if (cur) cur.classList.remove('focused');
    idx = Math.max(0, Math.min(items.length - 1, idx + dir));
    items[idx].classList.add('focused');
    if (input) input.value = items[idx].getAttribute('data-city');
  }

  // ── Auth state — idempotent, re-callable ─────────────────────
  function initAuthState() {
    var section = document.getElementById('navAuthSection');
    if (!section) return;

    var token = getToken();
    var user  = getUser();

    if (token && user && user.name) {
      var init  = user.name.charAt(0).toUpperCase();
      var first = user.name.split(' ').pop();

      section.innerHTML =
        '<div class="nav-user" id="navUserBtn" tabindex="0" role="button" aria-haspopup="true" aria-expanded="false">'
          + '<div class="nav-avatar">' + esc(init) + '</div>'
          + '<span class="nav-user-name hide-mobile">' + esc(first) + '</span>'
          + '<span style="font-size:10px;color:var(--text-3)">▾</span>'
        + '</div>'
        + '<div class="nav-user-dropdown" id="navUserDropdown">'
          + '<div class="nud-header">'
            + '<div class="nud-avatar">' + esc(init) + '</div>'
            + '<div><div class="nud-name">' + esc(user.name) + '</div>'
            + '<div class="nud-email">' + esc(user.email||'') + '</div>'
            + '<div style="font-size: 11px; font-weight: 700; color: var(--primary); margin-top: 4px;">☁️ Cấp ' + (user.cloudLevel || 1) + ' | ' + (user.cloudPoints || 0) + ' XP</div></div>'
          + '</div>'
          + '<div class="nud-divider"></div>'
          + '<a href="' + PATHS.profile + '" class="nud-item">👤 Trang cá nhân</a>'
          + '<a href="' + PATHS.orders  + '" class="nud-item">📋 Đơn hàng của tôi</a>'
          + '<a href="' + PATHS.profile + '#wishlist" class="nud-item">❤️ Yêu thích</a>'
          + (user.role === 'admin' ? '<a href="' + PATHS.admin + '" class="nud-item nud-admin">⚙️ Quản trị</a>' : '')
          + '<div class="nud-divider"></div>'
          + '<div class="nud-item nud-logout" id="navLogoutBtn">🚪 Đăng xuất</div>'
        + '</div>';

      var btn = document.getElementById('navUserBtn');
      var dd  = document.getElementById('navUserDropdown');

      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        userMenuOpen = !userMenuOpen;
        dd.classList.toggle('open', userMenuOpen);
        btn.setAttribute('aria-expanded', String(userMenuOpen));
      });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
      });
      document.addEventListener('click', function (e) {
        if (btn && !btn.contains(e.target) && dd && !dd.contains(e.target)) {
          userMenuOpen = false; dd.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
      document.getElementById('navLogoutBtn').addEventListener('click', function () {
        localStorage.removeItem('ws_token');
        localStorage.removeItem('ws_user');
        global.location.href = PATHS.home;  // absolute — Fix 2
      });

    } else {
      section.innerHTML =
        '<a href="' + PATHS.login    + '" class="nav-login">Đăng nhập</a>'
        + '<a href="' + PATHS.register + '" class="nav-register">Đăng ký</a>';
    }

    // Mobile link
    var mob = document.getElementById('mobileAuthLink');
    if (mob) {
      if (token && user) {
        mob.textContent = '🚪 Đăng xuất'; mob.href = '#';
        var newMob = mob.cloneNode(true);
        mob.parentNode.replaceChild(newMob, mob);
        newMob.addEventListener('click', function (e) {
          e.preventDefault();
          localStorage.removeItem('ws_token'); localStorage.removeItem('ws_user');
          global.location.href = PATHS.home;
        });
      } else {
        mob.textContent = '👤 Đăng nhập'; mob.href = PATHS.login;
      }
    }
  }

  // ── Cart badge ───────────────────────────────────────────────
  function initCartBadge() {
    updateCartBadge();
    global.addEventListener('cartUpdated', updateCartBadge);
    document.addEventListener('cartUpdated', updateCartBadge);
  }
  function updateCartBadge() {
    var badge = document.getElementById('cartBadge');
    if (!badge) return;
    var count = 0;
    try { count = JSON.parse(localStorage.getItem('ws_cart')||'[]').reduce(function(s,i){return s+(i.quantity||0);},0); } catch(e){}
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }

  // ── Active page ──────────────────────────────────────────────
  function highlightActivePage() {
    var path = global.location.pathname;
    document.querySelectorAll('[data-page]').forEach(function (el) {
      var pg = el.getAttribute('data-page');
      var active =
        (pg==='home'     && (path==='/'||path.endsWith('index.html'))) ||
        (pg==='forecast' && (path.indexOf('forecast')!==-1 || path.indexOf('vietnam-weather-map')!==-1)) ||
        (pg==='shop'     && path.indexOf('shop')!==-1) ||
        (pg==='cart'     && path.indexOf('cart')!==-1) ||
        (pg==='deals'    && path.indexOf('promotions')!==-1) ||
        (pg==='community' && path.indexOf('community')!==-1);
      el.classList.toggle('active', active);
    });
  }

  // Re-render on login event
  document.addEventListener('wsLogin', initAuthState);
  global.addEventListener('wsLogin', initAuthState);
  global.addEventListener('storage', function (e) {
    if (!e.key || e.key === 'ws_token' || e.key === 'ws_user') initAuthState();
    if (!e.key || e.key === 'ws_cart')  updateCartBadge();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNavbar);
  } else {
    initNavbar();
  }

}(window));
