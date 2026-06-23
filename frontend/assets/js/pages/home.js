/**
 * home.js — Homepage weather + products
 * Fix 3: guaranteed weather fetch with city fallback
 * Fix 4: weather metrics render correctly
 */
(function (global) {
  'use strict';

  var currentCity   = null;
  var currentCoords = null;

  var MASCOT_SKINS_LIST = [
    { id: "golden_glasses", name: "Kính mát mạ vàng", cost: 150, emoji: "🕶️", desc: "Mắt kính mạ vàng lấp lánh cho mây vẻ ngoài siêu ngầu." },
    { id: "santa_hat",      name: "Mũ Noel ấm áp", cost: 250, emoji: "🎅", desc: "Chiếc mũ Giáng Sinh đỏ tươi giúp mây luôn ấm áp." },
    { id: "royal_crown",    name: "Vương miện hoàng gia", cost: 400, emoji: "👑", desc: "Vương miện lộng lẫy bằng vàng rực rỡ đính đá xanh." },
    { id: "lucky_balloons", name: "Bóng bay may mắn", cost: 200, emoji: "🎈", desc: "Chùm bóng bay lơ lửng nhiều màu sắc cột bên hông mây." }
  ];


  // ── Boot ─────────────────────────────────────────────────────
  function init() {
    var WS = global.WS;

    // Safety guard — WS must be ready
    if (!WS || typeof WS.getLastCity !== 'function' || typeof WS.fetchJSON !== 'function') {
      console.error('[home.js] window.WS not initialised — check script load order');
      setText('heroCity', 'Lỗi khởi tạo — tải lại trang');
      return;
    }

    // Fix 3: getLastCity() always returns non-empty string (storage.js guarantees it)
    currentCity = WS.getLastCity();

    updateHeroTime();
    setInterval(updateHeroTime, 60000);

    // Listen for city changes from navbar search
    function onCity(e) {
      if (!e || !e.detail || !e.detail.city) return;
      currentCity   = e.detail.city;
      currentCoords = null;
      WS.setLastCity(currentCity);
      loadWeather();
    }
    document.addEventListener('citySelected', onCity);
    global.addEventListener('citySelected', onCity);

    // Check city URL query parameter
    var urlParams = new URLSearchParams(global.location.search);
    var cityParam = urlParams.get("city");
    if (cityParam && cityParam.trim()) {
      currentCity = cityParam.trim();
      currentCoords = null;
      WS.setLastCity(currentCity);
      loadWeather();
    } else {
      // Try GPS first, fall back to stored city
      tryGPS(function (coords) {
        currentCoords = coords;
        loadWeather();   // always called regardless of GPS result
      });
    }

    global.addEventListener('hashchange', scrollToHash);
    loadHomeNews();

    if (WS.initMascot) {
      WS.initMascot();
    }

    // Mascot Wardrobe Toggle Events
    var toggleBtn = document.getElementById('mascotWardrobeToggle');
    var closeBtn = document.getElementById('mascotWardrobeClose');
    var panel = document.getElementById('mascotWardrobePanel');

    if (toggleBtn && panel) {
      toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) {
          loadHomepageWardrobe();
        }
      });
    }

    if (closeBtn && panel) {
      closeBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        panel.classList.remove('open');
      });
    }

    document.addEventListener('click', function (e) {
      if (panel && panel.classList.contains('open')) {
        if (!panel.contains(e.target) && e.target !== toggleBtn) {
          panel.classList.remove('open');
        }
      }
    });
  }

  // ── Geolocation ──────────────────────────────────────────────
  function tryGPS(cb) {
    if (!navigator.geolocation) { cb(null); return; }
    var done = false;
    // Hard timeout — don't wait more than 6 s
    var t = setTimeout(function () { if (!done) { done = true; cb(null); } }, 6000);
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        if (done) return; done = true; clearTimeout(t);
        cb({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      function () { if (done) return; done = true; clearTimeout(t); cb(null); },
      { timeout: 5000, maximumAge: 600000 }
    );
  }

  // ── Load weather + forecast + suggestions ────────────────────
  function loadWeather() {
    var WS     = global.WS;
    var params = currentCoords
      ? { lat: currentCoords.lat, lon: currentCoords.lon }
      : { city: currentCity };

    // Show loading state so user knows something is happening
    setText('heroCity', '🔄 Đang tải thời tiết...');
    setText('heroDesc', '');
    setText('heroTemp', '--');

    Promise.all([
      WS.getCurrentWeather(params),
      WS.getForecast(currentCity),
      WS.getWeatherSuggestions(params),
    ])
    .then(function (results) {
      var wRes = results[0], fRes = results[1], sRes = results[2];

      if (wRes && wRes.success && wRes.weather) {
        renderWeather(wRes.weather);
        renderInsights(wRes.weather);  // new: weather details grid
        initSmartRecommendations(wRes.weather); // ⭐ Weather Smart Recommendation Engine (Phase 8)
      } else {
        setText('heroCity',  '⚠️ Không lấy được thời tiết');
        setText('heroDesc',  'Kiểm tra API key OpenWeatherMap');
        setText('heroTemp',  '--');
      }

      if (fRes && fRes.success) {
        if (fRes.forecast) renderWeeklyFull(fRes.forecast);
        if (fRes.list)     render24HTimeline(fRes.list); // ⭐ 24H Weather Timeline (Phase 8 - Enhanced)
      }
      if (sRes && sRes.success)                  renderSuggestions(sRes);

      // Scroll to anchor if present in URL
      scrollToHash();
    })
    .catch(function (err) {
      console.error('[home.js] loadWeather:', err);
      
      var errMsg = err.message || '';
      var is404 = errMsg.indexOf('404') !== -1 || errMsg.toLowerCase().indexOf('not found') !== -1;

      if (is404 && currentCity !== 'Hà Nội' && currentCity !== 'Hanoi') {
        WS.toast('⚠️ Không tìm thấy thành phố "' + currentCity + '". Đang quay lại Hà Nội!', 'warning');
        currentCity = 'Hà Nội';
        currentCoords = null;
        WS.setLastCity(currentCity);
        
        // Remove invalid city from query param
        if (global.history && global.history.replaceState) {
          var url = new URL(global.location.href);
          url.searchParams.delete('city');
          global.history.replaceState({}, '', url.pathname + url.search);
        }
        loadWeather();
      } else {
        setText('heroCity', '❌ ' + (err.message || 'Lỗi kết nối backend'));
        setText('heroDesc', 'Đảm bảo backend đang chạy tại https://weather-clear-backend.onrender.com');
        WS.toast('Lỗi tải thời tiết: ' + (err.message || ''), 'error');
      }
    });
  }

  // ── Render weather card ──────────────────────────────────────
  function renderWeather(w) {
    var WS = global.WS;
    setText('heroCity',     (w.city || '') + (w.country ? ', ' + w.country : ''));
    setText('heroTemp',     w.temp   != null ? String(w.temp) : '--');
    setText('heroDesc',     cap(w.description || ''));
    setText('heroHumidity', w.humidity  != null ? w.humidity + '%'    : '--%');
    setText('heroWind',     w.windSpeed != null ? w.windSpeed + ' km/h' : '-- km/h');
    setText('heroFeels',    w.feelsLike != null ? w.feelsLike + '°C'  : '--°C');
    setText('heroUV',       w.uvi       != null ? String(w.uvi)       : 'N/A');
    setText('heroPressure', w.pressure  != null ? w.pressure + ' hPa' : '-- hPa');
    setText('heroVis',      w.visibility != null ? Math.round(w.visibility / 1000) + ' km' : '-- km');

    var icon = document.getElementById('heroIcon');
    if (icon && WS.getWeatherEmoji) icon.textContent = WS.getWeatherEmoji(w.weatherId);

    // Phase 4: Update shared weather background theme
    global.dispatchEvent(new CustomEvent('weatherThemeUpdate', { detail: { weatherId: w.weatherId, icon: w.icon, temp: w.temp } }));

    // Phase 2: Render weather experience layer
    renderAlertBar(w);
    renderChecklist(w);
    renderAssistant(w);
    renderWeatherInsights(w); // ⭐ Weather Insights Center (Phase 8)
  }

  // ── Render dynamic alert bar / Weather Saying Generator ───────
  function renderAlertBar(w) {
    var container = document.getElementById('homeAlertContainer');
    if (!container) return;

    var uv = w.uvi || 0;
    var temp = w.temp || 0;
    var wid = w.weatherId || 800;
    var wind = w.windSpeed || 0;
    var icon = w.icon || '01d';
    var isNight = icon.indexOf('n') !== -1;

    var alerts = [];

    // 1. Extreme warnings (highest priority)
    if (uv >= 8) {
      alerts.push({ level: 'red', icon: '☀️', text: 'Chỉ số UV đang cực kỳ gay gắt (' + uv + '). Hãy bôi kem chống nắng và tránh hoạt động ngoài trời nắng gắt.' });
    } else if (uv >= 6) {
      alerts.push({ level: 'orange', icon: '🕶️', text: 'Chỉ số UV ở mức cao (' + uv + '). Nhớ đeo kính râm và mang ô chống tia UV khi ra đường.' });
    }
    
    if (wid >= 200 && wid < 300) {
      alerts.push({ level: 'red', icon: '⚡', text: 'Trời đang có dông sét nguy hiểm. Hạn chế đi lại dưới các tán cây lớn và vật kim loại.' });
    } else if (wid >= 300 && wid < 600) {
      alerts.push({ level: 'yellow', icon: '🌧️', text: 'Trời đang có mưa dông. Hãy chuẩn bị sẵn ô (dù) hoặc áo mưa siêu nhẹ từ WeatherClear.' });
    } else if (wid >= 600 && wid < 700) {
      alerts.push({ level: 'red', icon: '❄️', text: 'Nhiệt độ xuống thấp và buốt lạnh. Nhớ giữ ấm cổ, mặc áo khoác dày và đi tất ấm nhé.' });
    }
    
    if (wind > 28) {
      alerts.push({ level: 'orange', icon: '💨', text: 'Gió giật mạnh (' + wind + ' km/h). Tránh đậu xe dưới cây cổ thụ hoặc các biển quảng cáo lớn.' });
    }
    
    if (temp >= 37) {
      alerts.push({ level: 'red', icon: '🥵', text: 'Nhiệt độ ngoài trời cực kỳ nắng nóng (' + temp + '°C). Hãy ở trong nhà và hạn chế vận động mạnh ngoài trời.' });
    } else if (temp >= 34) {
      alerts.push({ level: 'orange', icon: '🥵', text: 'Nhiệt độ ngoài trời rất cao (' + temp + '°C). Hãy chú ý uống nước đều đặn và tìm bóng râm.' });
    }

    // 2. Contextual pleasant sayings (if no extreme warning)
    if (alerts.length === 0) {
      var sayings = [];
      if (isNight) {
        if (temp >= 28) {
          sayings = [
            { level: 'orange', icon: '🌌', text: 'Đêm nay trời khá oi nóng (' + temp + '°C). Hãy bật điều hòa ở mức vừa phải và thưởng thức một ly nước mát.' },
            { level: 'orange', icon: '🍹', text: 'Trời đêm nóng bức. Rất thích hợp để thưởng thức một ly nước ép mát lạnh cùng gia đình.' }
          ];
        } else if (temp <= 18) {
          sayings = [
            { level: 'yellow', icon: '🌙', text: 'Đêm nay trời lạnh buốt (' + temp + '°C). Hãy đắp chăn ấm và nhâm nhi một tách trà gừng nóng nhé.' },
            { level: 'yellow', icon: '🧦', text: 'Thời tiết ban đêm lạnh sâu. Đừng quên đi tất ấm trước khi ngủ nha.' }
          ];
        } else {
          sayings = [
            { level: 'yellow', icon: '✨', text: 'Thời tiết đêm nay rất trong lành và mát mẻ (' + temp + '°C), thích hợp để thư giãn sau ngày dài làm việc.' },
            { level: 'yellow', icon: '🌙', text: 'Bầu trời đêm tĩnh lặng, gió nhẹ mơn man. Chúc bạn có một giấc ngủ thật ngon và tràn ngập giấc mơ đẹp!' },
            { level: 'yellow', icon: '🍵', text: 'Trời se lạnh về đêm. Một cuốn sách hay cùng tách trà nóng sẽ là sự kết hợp tuyệt vời lúc này.' }
          ];
        }
      } else {
        // Daytime
        if (wid >= 801 && wid <= 804) { // Cloudy
          sayings = [
            { level: 'yellow', icon: '☁️', text: 'Trời nhiều mây che bớt nắng gắt (' + temp + '°C). Thời tiết rất mát mẻ để rủ bạn bè đi cà phê dạo phố.' },
            { level: 'yellow', icon: '⛅', text: 'Hôm nay trời râm mát, gió thổi hiu hiu. Rất thích hợp cho các hoạt động thể thao ngoài trời.' },
            { level: 'yellow', icon: '☕', text: 'Thời tiết mát mẻ đầy mây, nhâm nhi một tách cà phê phin nóng và ngắm phố phường thật chill.' }
          ];
        } else if (wid === 800) { // Clear
          sayings = [
            { level: 'yellow', icon: '☀️', text: 'Hôm nay nắng đẹp rực rỡ, trời trong xanh (' + temp + '°C). Một ngày tuyệt vời để đi dã ngoại hoặc chụp ảnh picnic!' },
            { level: 'yellow', icon: '🌈', text: 'Bầu trời quang đãng, nắng ấm chan hòa. Chúc bạn có một ngày mới tràn đầy năng lượng và niềm vui!' },
            { level: 'yellow', icon: '🥤', text: 'Trời nắng ráo và đẹp đẽ. Uống đủ nước và tự tin thực hiện các dự định hôm nay nhé!' }
          ];
        } else if (temp <= 22 && temp > 15) { // Cool
          sayings = [
            { level: 'yellow', icon: '🧥', text: 'Thời tiết se se lạnh tuyệt đẹp (' + temp + '°C). Hãy khoác một chiếc áo gió mỏng và tự tin xuống phố nhé.' },
            { level: 'yellow', icon: '🍂', text: 'Trời thu mát mẻ se se lạnh. Rất thích hợp để thưởng thức một bát phở nóng hổi khởi đầu ngày mới.' }
          ];
        } else if (temp <= 15) { // Cold
          sayings = [
            { level: 'yellow', icon: '🧣', text: 'Trời hôm nay lạnh sâu (' + temp + '°C). Bạn nhớ mặc áo len ấm và đeo khăn quàng cổ khi ra đường.' },
            { level: 'yellow', icon: '🍲', text: 'Thời tiết buốt lạnh thế này, rủ bạn bè ăn một nồi lẩu ấm cúng thì còn gì bằng!' }
          ];
        } else { // Normal/Default
          sayings = [
            { level: 'yellow', icon: '🌤️', text: 'Thời tiết hôm nay rất ôn hòa và dễ chịu (' + temp + '°C), thích hợp cho mọi kế hoạch học tập và làm việc.' },
            { level: 'yellow', icon: '✨', text: 'Ngày hôm nay thời tiết chiều lòng người. Hãy tận hưởng làn gió mát lành và tràn đầy năng lượng nhé!' }
          ];
        }
      }

      // Pick a random saying from the matched category
      var randomIndex = Math.floor(Math.random() * sayings.length);
      alerts.push(sayings[randomIndex]);
    }

    var alert = alerts[0];
    container.innerHTML = 
      '<div class="weather-alert level-' + alert.level + '">' +
        '<span class="alert-icon">' + alert.icon + '</span>' +
        '<span>' + esc(alert.text) + '</span>' +
      '</div>';
  }

  // ── Render mang gi hom nay checklist ─────────────────────────
  function renderChecklist(w) {
    var container = document.getElementById('homeChecklistContainer');
    if (!container) return;

    var uv = w.uvi || 0;
    var temp = w.temp || 0;
    var wid = w.weatherId || 800;
    var wind = w.windSpeed || 0;
    var desc = (w.description || '').toLowerCase();
    var icon = w.icon || '01d';
    var isNight = icon.indexOf('n') !== -1;

    var isRain = (wid >= 200 && wid < 600) || desc.indexOf('mưa') !== -1;
    var isSunny = !isNight && (wid === 800 || uv >= 3);
    var isHot = temp >= 26 || (!isNight && uv >= 5);
    var isCold = temp <= 22 || wind >= 20;

    var items = [
      { label: 'Ô (Dù)', recommended: isRain || (isSunny && uv >= 6) },
      { label: 'Áo mưa', recommended: isRain },
      { label: 'Kem chống nắng', recommended: isSunny },
      { label: 'Nước uống', recommended: isHot },
      { label: 'Áo khoác', recommended: isCold }
    ];

    var checklistHtml = items.map(function (item) {
      var statusClass = item.recommended ? 'active' : 'inactive';
      var statusIcon = item.recommended ? '✓' : '✗';
      return '<div class="checklist-item ' + statusClass + '">' +
        '<span class="checklist-status">' + statusIcon + '</span>' +
        '<span class="checklist-label">' + esc(item.label) + '</span>' +
      '</div>';
    }).join('');

    container.innerHTML = 
      '<div class="checklist-card">' +
        '<div class="checklist-header">' +
          '<span class="checklist-title-icon">🎒</span>' +
          '<div class="checklist-title-text">' +
            '<div class="checklist-title">Hôm nay nên mang gì?</div>' +
            '<div class="checklist-subtitle">Vật dụng khuyên dùng cho thời tiết</div>' +
          '</div>' +
        '</div>' +
        '<div class="checklist-grid">' +
          checklistHtml +
        '</div>' +
      '</div>';
  }

  // ── Render conversational weather assistant ──────────────────
  function renderAssistant(w) {
    var container = document.getElementById('homeAssistantContainer');
    if (!container) return;

    var temp = w.temp || 0;
    var uv = w.uvi || 0;
    var wid = w.weatherId || 800;
    var wind = w.windSpeed || 0;
    var icon = w.icon || '01d';
    var isNight = icon.indexOf('n') !== -1;

    var advice = "";
    var chips = [];
    var avatar = isNight ? "🌙" : "🌤️";

    if (isNight) {
      if (wid >= 200 && wid < 600) {
        advice = "Đêm nay trời có mưa rào. Hạn chế ra ngoài nếu không cần thiết, nhớ mang theo ô hoặc áo mưa và di chuyển cẩn thiện.";
        chips = ["Áo mưa", "Ô che mưa", "Dép đi mưa"];
      } else if (temp <= 18) {
        advice = "Đêm nay trời buốt lạnh. Hãy giữ ấm cơ thể, mặc áo khoác ấm khi ra ngoài và giữ ấm cổ họng trước khi ngủ.";
        chips = ["Áo khoác dày", "Tất ấm", "Trà gừng ấm"];
      } else if (temp >= 28) {
        advice = "Trời đêm oi bức và nóng nực. Bạn nên bật điều hòa ở mức vừa phải, uống một ly nước mát và mặc đồ thoáng mát.";
        chips = ["Nước mát", "Quạt mini", "Đồ ngủ mỏng"];
      } else {
        advice = "Bầu trời đêm nay rất trong lành và mát mẻ. Rất lý tưởng để dạo bộ nhẹ nhàng hoặc mở cửa sổ đón làn gió tự nhiên.";
        chips = ["Áo khoác nhẹ", "Giày đi bộ", "Nước uống"];
      }
    } else {
      if (wid >= 200 && wid < 600) {
        advice = "Hôm nay trời có mưa rào. Bạn hãy mang theo ô hoặc áo mưa che chắn, đi giày có độ bám tốt để tránh trơn trượt.";
        chips = ["Áo mưa", "Ô che mưa", "Dép đi mưa"];
      } else if (uv >= 6) {
        advice = "Chỉ số UV hôm nay đạt mức rất cao. Hãy bôi kem chống nắng SPF50+ trước khi ra ngoài 20 phút và đeo kính râm bảo vệ da mắt.";
        chips = ["Kem chống nắng", "Kính râm", "Áo khoác chống nắng"];
      } else if (temp <= 18) {
        advice = "Thời tiết đang lạnh giữ nhiệt kém. Bạn nên mặc áo khoác giữ ấm nhiều lớp, quàng khăn cổ giữ ấm khi ra ngoài để bảo vệ hô hấp.";
        chips = ["Áo khoác phao", "Khăn len quàng cổ", "Trà gừng ấm"];
      } else if (temp >= 33) {
        advice = "Trời rất nắng nóng gay gắt. Hạn chế đi ngoài đường giờ trưa từ 11h-15h, mặc đồ thoáng mát và mang theo nước điện giải.";
        chips = ["Mũ rộng vành", "Nước bù khoáng", "Xịt khoáng làm mát"];
      } else {
        advice = "Thời tiết ngày hôm nay mát mẻ và trong lành, rất lý tưởng cho các hoạt động ngoài trời. Hãy đem theo bình nước cá nhân để bổ sung nước.";
        chips = ["Kính mát", "Giày chạy bộ", "Nước uống"];
      }
    }

    var chipsHtml = chips.map(function(chip) {
      return '<span class="assistant-chip">' + esc(chip) + '</span>';
    }).join("");

    container.innerHTML = 
      '<div class="assistant-widget" style="margin-bottom: 0;">' +
        '<div class="assistant-avatar">' + avatar + '</div>' +
        '<div class="assistant-content">' +
          '<p class="assistant-text">"' + advice + '"</p>' +
          '<div class="assistant-chips-label">Đề xuất mang theo:</div>' +
          '<div class="assistant-chips">' + chipsHtml + '</div>' +
        '</div>' +
      '</div>';
  }


  // ── Render 7-day forecast full list ──────────────────────────
  function renderWeeklyFull(days) {
    var list = document.getElementById('homeWeeklyList');
    if (!list || !days || !days.length) return;
    var WS       = global.WS;
    var todayStr = new Date().toDateString();

    list.innerHTML = days.map(function (d) {
      var isToday = new Date(d.date).toDateString() === todayStr;
      var dayName = isToday ? 'Hôm nay' : (WS.getDayName ? WS.getDayName(d.date) : d.date);
      var tMin = d.tempMin != null ? d.tempMin : (d.temp - 4);
      var tMax = d.tempMax != null ? d.tempMax : (d.temp + 3);
      var emoji = WS.getWeatherEmoji ? WS.getWeatherEmoji(d.weatherId) : '⛅';
      var range = tMax - 15;
      var fillW = Math.max(Math.min(Math.round(range / 25 * 100), 100), 10);

      return '<div class="hwl-row' + (isToday ? ' hwl-today' : '') + '">'
        + '<div class="hwl-day' + (isToday ? ' hwl-day-today' : '') + '">' + esc(dayName) + '</div>'
        + '<div class="hwl-icon">' + emoji + '</div>'
        + '<div class="hwl-desc">' + esc(cap(d.description || '')) + '</div>'
        + '<div class="hwl-range">'
          + '<span class="hwl-lo">' + tMin + '°</span>'
          + '<div class="hwl-bar"><div class="hwl-fill" style="width:' + fillW + '%"></div></div>'
          + '<span class="hwl-hi">' + tMax + '°</span>'
        + '</div>'
        + '<div class="hwl-hum">💧 ' + (d.humidity || 0) + '%</div>'
        + '</div>';
    }).join('');
  }

  function getUVLevel(index) {
    var levels = [
      { max: 2,  label: "Thấp",      color: "#4ade80" },
      { max: 5,  label: "Trung bình", color: "#fbbf24" },
      { max: 7,  label: "Cao",        color: "#fb923c" },
      { max: 10, label: "Rất cao",    color: "#ef4444" },
      { max: 99, label: "Nguy hiểm",  color: "#a855f7" },
    ];
    for (var i = 0; i < levels.length; i++) {
      if (index <= levels[i].max) return levels[i];
    }
    return levels[levels.length - 1];
  }

  // ── Render weather insights details grid ─────────────────────
  function renderInsights(w) {
    var grid = document.getElementById('homeInsightsGrid');
    if (!grid) return;

    var uvPct = Math.min(Math.round(((w.uvi || 0) / 11) * 100), 100);
    var cursor = document.getElementById("uvCursor");
    if (cursor) cursor.style.left = uvPct + "%";

    var arrow = document.getElementById("windArrow");
    if (arrow) arrow.style.transform = "rotate(" + (w.windDeg || 135) + "deg)";

    setText("condWind",     w.windSpeed);
    setText("condWindGust", w.windGust ? w.windGust + " km/h" : "—");

    var uvLevel = getUVLevel(w.uvi || 0);
    setText("condUVVal",   w.uvi || "N/A");
    setText("condUVLabel", uvLevel.label);

    setText("condHumidity", w.humidity + "%");
    setText("condDewPoint", w.dewPoint ? w.dewPoint + "°C" : "—");
    setText("condVis",      Math.round((w.visibility || 10000) / 1000));

    var bar = document.getElementById("fcHumidityBar2");
    if (bar) bar.style.width = w.humidity + "%";

    // Dynamic AQI Calculations
    var aqiVal = 45;
    var aqiLabel = "Tốt";
    var aqiDesc = "Không khí trong lành, sạch sẽ.";

    if (w.weatherId >= 200 && w.weatherId < 600) {
      aqiVal = 22;
      aqiLabel = "Rất tốt";
      aqiDesc = "Mưa lọc không khí sạch sẽ.";
    } else if (w.weatherId >= 700 && w.weatherId < 800) {
      aqiVal = 85;
      aqiLabel = "Trung bình";
      aqiDesc = "Hiện tượng mù hoặc bụi mịn nhẹ.";
    } else if (w.windSpeed > 30) {
      aqiVal = 62;
      aqiLabel = "Trung bình";
      aqiDesc = "Gió cuốn nhẹ bụi mặt đất.";
    }

    setText("condPressure", w.pressure || 1012);
    setText("condAQIVal", aqiVal);
    setText("condAQILabel", "(" + aqiLabel + ")");
    setText("condAQIDesc", aqiDesc);
  }

  // ── Render suggested products ────────────────────────────────
  function renderSuggestions(res) {
    var WS       = global.WS;
    var scroll   = document.getElementById('suggestProductsRow');
    var tagEl    = document.getElementById('suggestWeatherTag');
    var subEl    = document.getElementById('suggestSubtitle');
    if (!scroll) return;

    var TAG_LABELS = {
      rain:'🌧️ Đồ mưa được gợi ý', sunny:'☀️ Chống nắng được gợi ý',
      cold:'🧊 Giữ ấm được gợi ý',  windy:'💨 Chắn gió được gợi ý',
      all :'🌀 Phù hợp mọi thời tiết',
    };
    var w = res.weather || {};
    if (tagEl) tagEl.textContent = TAG_LABELS[w.weatherTag] || 'Gợi ý cho bạn';
    if (subEl) subEl.textContent = w.description
      ? 'Dựa trên thời tiết — ' + cap(w.description)
      : 'Sản phẩm phù hợp với thời tiết hiện tại';

    var products = res.suggestedProducts || [];
    if (!products.length) {
      scroll.innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:8px 0">Chưa có sản phẩm gợi ý.</p>';
      return;
    }

    if (WS.saveProductsToCache) {
      WS.saveProductsToCache(products);
    }

    scroll.innerHTML = products.map(function (p) {
      var price  = p.salePrice || p.price;
      var imgSrc = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
      var saleBadge = (p.salePrice && p.salePrice < p.price && WS.formatPrice)
        ? '<span class="hpc-sale">' + WS.formatPrice(p.price) + '</span>' : '';

      var scoreHtml = '';
      if (WS.calculateWeatherScore) {
        var scoreRes = WS.calculateWeatherScore(p, w);
        if (scoreRes && scoreRes.score != null) {
          scoreHtml = '<span class="hpc-match-badge" style="position: absolute; top: 6px; left: 6px; background: ' + scoreRes.color + '; font-size: 9px; font-weight: 800; color: #fff; padding: 2px 5px; border-radius: 5px; box-shadow: 0 1px 3px rgba(0,0,0,0.15); display: inline-flex; align-items: center; gap: 2px; z-index: 2;">\uD83C\uDFAF ' + scoreRes.score + '%</span>';
        }
      }

      return '<a href="' + WS.toAppPath('/pages/product.html?id=' + esc(p._id)) + '" class="home-prod-card">'
        + '<div class="hpc-thumb" style="position: relative;">'
          + scoreHtml
          + (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="' + esc(p.name) + '" loading="lazy">' : '🛍️')
        + '</div>'
        + '<div class="hpc-name">' + esc(p.name) + '</div>'
        + '<div class="hpc-price-row">'
          + '<div><span class="hpc-price">' + WS.formatPrice(price) + '</span>' + saleBadge + '</div>'
          + '<button class="hpc-add" data-id="' + esc(p._id) + '" type="button">+</button>'
        + '</div>'
        + '</a>';
    }).join('');

    bindCart(scroll);
  }

  // ── Load hot products ────────────────────────────────────────
  function loadHotProducts() {
    var WS = global.WS;
    if (!WS.getProducts) return;
    WS.getProducts({ sort: '-sold', limit: 8 })
      .then(function (res) {
        if (res && res.success && res.products) renderHotGrid(res.products);
      })
      .catch(function () {});
  }

  function renderHotGrid(products) {
    var WS   = global.WS;
    var grid = document.getElementById('hotProductsGrid');
    if (!grid || !products.length) return;

    grid.innerHTML = products.map(function (p) {
      var price   = p.salePrice || p.price;
      var imgSrc  = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
      var catName = p.category && p.category.name ? p.category.name : '';
      var saleBadge = (p.salePrice && p.salePrice < p.price)
        ? '<span class="gpc-sale">' + WS.formatPrice(p.price) + '</span>' : '';
      var discount = (p.salePrice && p.salePrice < p.price)
        ? '<span class="gpc-discount">-' + Math.round((1-p.salePrice/p.price)*100) + '%</span>' : '';

      return '<a href="' + WS.toAppPath('/pages/product.html?id=' + esc(p._id)) + '" class="grid-prod-card">'
        + '<div class="gpc-img">'
          + discount
          + (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="' + esc(p.name) + '" loading="lazy">'
                    : '<span style="font-size:40px">' + esc(p.name.charAt(0)) + '</span>')
        + '</div>'
        + '<div class="gpc-body">'
          + '<div class="gpc-cat">' + esc(catName) + '</div>'
          + '<div class="gpc-name">' + esc(p.name) + '</div>'
          + '<div class="gpc-bottom">'
            + '<div><span class="gpc-price">' + WS.formatPrice(price) + '</span>' + saleBadge + '</div>'
            + '<button class="gpc-add" data-id="' + esc(p._id) + '" type="button">+</button>'
          + '</div>'
        + '</div>'
        + '</a>';
    }).join('');

    bindCart(grid);
  }

  // ── Add-to-cart binding ──────────────────────────────────────
  function bindCart(container) {
    container.querySelectorAll('[data-id]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        handleAdd(btn.getAttribute('data-id'), btn);
      });
    });
  }

  function handleAdd(id, btn) {
    var WS = global.WS;
    var orig = btn.textContent;
    btn.textContent = '…'; btn.disabled = true;
    WS.getProductById(id)
      .then(function (res) {
        if (res && res.success && res.product) {
          WS.addToCart(res.product);
          btn.textContent = '✓';
          setTimeout(function () { btn.textContent = orig; btn.disabled = false; }, 1500);
        } else { btn.textContent = orig; btn.disabled = false; }
      })
      .catch(function () {
        WS.toast('Không thể thêm vào giỏ hàng', 'error');
        btn.textContent = orig; btn.disabled = false;
      });
  }

  // ── Helpers ──────────────────────────────────────────────────
  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = (val !== null && val !== undefined && val !== '') ? String(val) : '--';
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
  function esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function updateHeroTime() {
    var el = document.getElementById('heroTime');
    if (el) el.textContent = new Date().toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' });
  }

  var currentNewsPage = 1;
  var newsLimit = 3;

  function loadHomeNews(page) {
    page = page || 1;
    currentNewsPage = page;
    
    var container = document.getElementById('homeNewsContainer');
    var pagContainer = document.getElementById('newsPagination');
    if (!container) return;

    if (!global.WS.getPosts) {
      console.warn('[home.js] WS.getPosts API helper not loaded');
      container.innerHTML = '<p style="color: var(--text-4); font-style: italic;">Tính năng tin tức tạm thời chưa sẵn sàng.</p>';
      return;
    }

    container.innerHTML = '<p style="color: var(--text-4); font-style: italic; padding: 20px 0; grid-column: 1 / -1; text-align: center;">🔄 Đang tải tin tức...</p>';

    global.WS.getPosts({ type: 'news', page: page, limit: newsLimit })
      .then(function (res) {
        if (res && res.success && res.posts && res.posts.length > 0) {
          container.innerHTML = res.posts.map(function (post) {
            var dateStr = global.WS.formatDate ? global.WS.formatDate(post.createdAt) : new Date(post.createdAt).toLocaleDateString('vi-VN');
            var authorName = post.authorName || 'Ban quản trị';
            var href = global.WS.toAppPath('/pages/article.html?id=' + post._id);
            
            var imageHtml = '';
            if (post.image) {
              var imgUrl = post.image;
              if (imgUrl.indexOf('http') !== 0) {
                imgUrl = 'https://weather-clear-backend.onrender.com' + imgUrl;
              }
              imageHtml = '<div class="news-card-thumb"><img src="' + esc(imgUrl) + '" alt="' + esc(post.title) + '" loading="lazy"></div>';
            }

            return '<a href="' + href + '" class="news-card">' +
              '<div>' +
                imageHtml +
                '<h3 class="news-title">' + esc(post.title) + '</h3>' +
                '<p class="news-summary">' + esc(post.summary || post.content.substring(0, 100) + '...') + '</p>' +
              '</div>' +
              '<div class="news-meta">' +
                '<span class="news-author">👤 ' + esc(authorName) + '</span>' +
                '<span>📅 ' + esc(dateStr) + '</span>' +
                '<span class="news-readmore">Đọc tiếp →</span>' +
              '</div>' +
            '</a>';
          }).join('');

          if (pagContainer) {
            renderNewsPagination(res.total, res.page, res.limit, pagContainer);
          }
        } else {
          container.innerHTML = '<p style="color: var(--text-4); font-style: italic; padding: 20px 0; grid-column: 1 / -1; text-align: center;">Chưa có tin tức thời tiết chính thức nào từ Admin.</p>';
          if (pagContainer) pagContainer.innerHTML = '';
        }
      })
      .catch(function (err) {
        console.error('[home.js] error loading news:', err);
        container.innerHTML = '<p style="color: var(--text-4); font-style: italic; padding: 20px 0; grid-column: 1 / -1; text-align: center;">Không thể tải tin tức lúc này.</p>';
        if (pagContainer) pagContainer.innerHTML = '';
      });
  }

  function renderNewsPagination(total, currentPage, limit, container) {
    var totalPages = Math.ceil(total / limit);
    if (totalPages <= 1) {
      container.innerHTML = '';
      return;
    }

    var html = '';
    
    // Previous button
    if (currentPage > 1) {
      html += '<button class="pag-btn" data-page="' + (currentPage - 1) + '">← Trước</button>';
    } else {
      html += '<button class="pag-btn" disabled>← Trước</button>';
    }

    // Page numbers
    for (var i = 1; i <= totalPages; i++) {
      if (i === currentPage) {
        html += '<button class="pag-btn active" disabled>' + i + '</button>';
      } else {
        html += '<button class="pag-btn" data-page="' + i + '">' + i + '</button>';
      }
    }

    // Next button
    if (currentPage < totalPages) {
      html += '<button class="pag-btn" data-page="' + (currentPage + 1) + '">Sau →</button>';
    } else {
      html += '<button class="pag-btn" disabled>Sau →</button>';
    }

    container.innerHTML = html;

    // Bind event listeners
    container.querySelectorAll('button[data-page]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var pageNum = parseInt(btn.getAttribute('data-page'), 10);
        loadHomeNews(pageNum);
        
        var newsSec = document.getElementById('home-news-section');
        if (newsSec) {
          newsSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // ── Mascot Wardrobe Panel Logic ──────────────────────────────
  function loadHomepageWardrobe() {
    var contentArea = document.getElementById('mascotWardrobeContent');
    if (!contentArea) return;

    var WS = global.WS;
    var isHidden = localStorage.getItem('ws_hide_default_accessories') === 'true';

    var html = '';
    html += '<div class="mwp-section-title">Cơ bản</div>';
    html += '<div class="mwp-item">';
    html += '  <div class="mwp-item-info">';
    html += '    <span class="mwp-item-emoji">🕶️</span>';
    html += '    <span class="mwp-item-name">Hiện phụ kiện mặc định</span>';
    html += '  </div>';
    html += '  <input type="checkbox" id="mwpDefaultAccToggle" style="cursor: pointer; width: 16px; height: 16px;" ' + (!isHidden ? 'checked' : '') + '>';
    html += '</div>';

    html += '<div class="mwp-section-title">Phụ kiện đặc biệt</div>';

    if (!WS.isLoggedIn()) {
      html += '<div style="text-align: center; padding: 12px 8px; font-size: 11px; color: var(--text-3);">';
      html += '  <p style="margin-bottom: 12px; line-height: 1.4;">Đăng nhập để mở khóa và trang bị các phụ kiện đặc biệt cho Mây! ☁️</p>';
      html += '  <a href="' + WS.toAppPath('/pages/login.html') + '" class="mwp-item-action btn-equip" style="display: block; text-decoration: none; text-align: center; font-size: 11px;">Đăng nhập</a>';
      html += '</div>';
      
      contentArea.innerHTML = html;
      bindHomepageWardrobeEvents(contentArea);
      return;
    }

    html += '<div class="mwp-points-info" style="font-size: 11px; font-weight: 700; color: var(--primary); margin: 4px 0 8px 4px;">';
    html += '  💰 Điểm mây: <span id="mwpPointsVal">...</span> XP';
    html += '</div>';
    html += '<div id="mwpSkinsList" style="display: flex; flex-direction: column; gap: 8px;">';
    html += '  <div style="font-size: 11px; color: var(--text-3); text-align: center; padding: 10px 0;">🔄 Đang tải tủ đồ...</div>';
    html += '</div>';

    contentArea.innerHTML = html;
    bindHomepageWardrobeEvents(contentArea);

    WS.getProfile()
      .then(function (res) {
        if (res && res.success && res.user) {
          var user = res.user;
          var cachedUser = JSON.parse(localStorage.getItem('ws_user') || '{}');
          Object.assign(cachedUser, {
            cloudPoints: user.cloudPoints,
            cloudXP: user.cloudXP,
            cloudLevel: user.cloudLevel,
            unlockedSkins: user.unlockedSkins || [],
            activeSkins: user.activeSkins || []
          });
          localStorage.setItem('ws_user', JSON.stringify(cachedUser));

          window.dispatchEvent(new Event('storage'));
          window.dispatchEvent(new Event('mascotSkinUpdate'));

          var ptsEl = document.getElementById('mwpPointsVal');
          if (ptsEl) ptsEl.textContent = user.cloudPoints || 0;

          var listEl = document.getElementById('mwpSkinsList');
          if (listEl) {
            var unlocked = user.unlockedSkins || [];
            var active = user.activeSkins || [];
            var points = user.cloudPoints || 0;

            listEl.innerHTML = MASCOT_SKINS_LIST.map(function (skin) {
              var isUnlocked = unlocked.includes(skin.id);
              var isActive = active.includes(skin.id);

              var actionBtn = '';
              if (!isUnlocked) {
                var canBuy = points >= skin.cost;
                var disabledAttr = canBuy ? '' : 'disabled';
                actionBtn = '<button class="mwp-item-action btn-buy" data-action="buy" data-id="' + skin.id + '" ' + disabledAttr + '>🛒 ' + skin.cost + ' XP</button>';
              } else if (!isActive) {
                actionBtn = '<button class="mwp-item-action btn-equip" data-action="equip" data-id="' + skin.id + '">Đeo</button>';
              } else {
                actionBtn = '<button class="mwp-item-action btn-unequip" data-action="unequip" data-id="' + skin.id + '">Tháo</button>';
              }

              return '<div class="mwp-item" title="' + esc(skin.desc) + '">' +
                '  <div class="mwp-item-info">' +
                '    <span class="mwp-item-emoji">' + skin.emoji + '</span>' +
                '    <span class="mwp-item-name">' + esc(skin.name) + '</span>' +
                '  </div>' +
                '  ' + actionBtn +
                '</div>';
            }).join('');

            listEl.querySelectorAll('.mwp-item-action').forEach(function (btn) {
              btn.addEventListener('click', function (e) {
                e.preventDefault();
                var skinId = btn.getAttribute('data-id');
                var act = btn.getAttribute('data-action');
                if (!skinId || !act) return;

                if (act === 'buy') {
                  var skin = MASCOT_SKINS_LIST.find(function(s) { return s.id === skinId; });
                  if (!skin) return;
                  if (!confirm('Bạn có chắc chắn muốn mua phụ kiện "' + skin.name + '" với giá ' + skin.cost + ' XP?')) return;
                  
                  btn.disabled = true;
                  btn.textContent = '⏳';

                  WS.buyMascotSkin(skinId)
                    .then(function (buyRes) {
                      if (buyRes && buyRes.success) {
                        WS.toast('Mua phụ kiện thành công!', 'success');
                        loadHomepageWardrobe();
                      } else {
                        WS.toast(buyRes.message || 'Mua thất bại', 'error');
                        btn.disabled = false;
                        btn.textContent = '🛒 ' + skin.cost + ' XP';
                      }
                    })
                    .catch(function (err) {
                      WS.toast(err.message || 'Lỗi kết nối', 'error');
                      btn.disabled = false;
                      btn.textContent = '🛒 ' + skin.cost + ' XP';
                    });
                } else if (act === 'equip') {
                  btn.disabled = true;
                  WS.equipMascotSkin(skinId, 'equip')
                    .then(function (eqRes) {
                      if (eqRes && eqRes.success) {
                        WS.toast('Đã trang bị phụ kiện lên mây!', 'success');
                        loadHomepageWardrobe();
                      } else {
                        WS.toast(eqRes.message || 'Trang bị thất bại', 'error');
                        btn.disabled = false;
                      }
                    })
                    .catch(function (err) {
                      WS.toast(err.message || 'Lỗi kết nối', 'error');
                      btn.disabled = false;
                    });
                } else if (act === 'unequip') {
                  btn.disabled = true;
                  WS.equipMascotSkin(skinId, 'unequip')
                    .then(function (unRes) {
                      if (unRes && unRes.success) {
                        WS.toast('Đã tháo phụ kiện xuống!', 'success');
                        loadHomepageWardrobe();
                      } else {
                        WS.toast(unRes.message || 'Tháo thất bại', 'error');
                        btn.disabled = false;
                      }
                    })
                    .catch(function (err) {
                      WS.toast(err.message || 'Lỗi kết nối', 'error');
                      btn.disabled = false;
                    });
                }
              });
            });
          }
        } else {
          var listEl = document.getElementById('mwpSkinsList');
          if (listEl) {
            listEl.innerHTML = '<div style="font-size: 11px; color: var(--text-3); text-align: center; padding: 10px 0;">⚠️ Lỗi tải thông tin tài khoản</div>';
          }
        }
      })
      .catch(function (err) {
        console.error('[home.js] error fetching profile for wardrobe:', err);
        var listEl = document.getElementById('mwpSkinsList');
        if (listEl) {
          listEl.innerHTML = '<div style="font-size: 11px; color: var(--text-3); text-align: center; padding: 10px 0;">⚠️ Lỗi kết nối máy chủ</div>';
        }
      });
  }

  function bindHomepageWardrobeEvents(container) {
    var defaultAccCheckbox = container.querySelector('#mwpDefaultAccToggle');
    if (defaultAccCheckbox) {
      defaultAccCheckbox.addEventListener('change', function () {
        localStorage.setItem('ws_hide_default_accessories', this.checked ? 'false' : 'true');
        var updateEvent = new Event('mascotSkinUpdate');
        window.dispatchEvent(updateEvent);
        document.dispatchEvent(updateEvent);
      });
    }
  }

  // ── Weather Smart Recommendation Engine ─────────────────────
  function initSmartRecommendations(weatherData) {
    var WS = global.WS;
    if (!WS || !WS.getProducts) return;

    // Lấy cache từ sessionStorage
    var products = null;
    try {
      var cached = sessionStorage.getItem('weatherclear_products_cache');
      if (cached) products = JSON.parse(cached);
    } catch (e) {
      console.warn('[home.js] Lỗi đọc cache sessionStorage:', e);
    }

    if (products && products.length > 0) {
      processAndRenderRecommendations(products, weatherData);
    } else {
      WS.getProducts({ limit: 100 })
        .then(function (res) {
          if (res && res.success && res.products && res.products.length > 0) {
            // Cache lại sản phẩm
            try {
              sessionStorage.setItem('weatherclear_products_cache', JSON.stringify(res.products));
            } catch (e) {}
            processAndRenderRecommendations(res.products, weatherData);
          } else {
            renderEmptyRecommendations();
          }
        })
        .catch(function (err) {
          console.error('[home.js] Không thể tải sản phẩm cho recommendation engine:', err);
          renderEmptyRecommendations();
        });
    }
  }

  function processAndRenderRecommendations(products, weatherData) {
    var WS = global.WS;
    if (!WS.calculateWeatherScore) return;

    // Tính điểm và đính kèm vào sản phẩm
    var scoredProducts = products.map(function (p) {
      var scoreInfo = WS.calculateWeatherScore(p, weatherData);
      return Object.assign({}, p, {
        weatherScoreInfo: scoreInfo
      });
    });

    // Sắp xếp giảm dần theo điểm số
    scoredProducts.sort(function (a, b) {
      return b.weatherScoreInfo.score - a.weatherScoreInfo.score;
    });

    // 1. Render Top 5 sản phẩm phù hợp nhất hôm nay (Section "Hôm nay nên mua gì?")
    renderSmartRecommendationsList(scoredProducts.slice(0, 5));

    // 2. Render Panel Khuyến nghị theo thời tiết (Trang forecast)
    renderWeatherAdvicePanel(scoredProducts, weatherData);
  }

  function renderSmartRecommendationsList(topProducts) {
    var WS = global.WS;
    var grid = document.getElementById('smartProductsGrid');
    if (!grid) return;

    if (!topProducts.length) {
      grid.innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:8px 0;grid-column: 1 / -1;text-align:center;">Không tìm thấy sản phẩm phù hợp.</p>';
      return;
    }

    grid.innerHTML = topProducts.map(function (p) {
      var scoreRes = p.weatherScoreInfo;
      var price = p.salePrice || p.price;
      var imgSrc = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
      var displayPrice = WS.formatPrice ? WS.formatPrice(price) : price + '₫';
      
      // Determine badge class
      var badgeClass = 'ws-badge-poor';
      var levelLabel = 'Poor Match';
      if (scoreRes.score >= 90) {
        badgeClass = 'ws-badge-excellent';
        levelLabel = 'Excellent Match';
      } else if (scoreRes.score >= 70) {
        badgeClass = 'ws-badge-good';
        levelLabel = 'Good Match';
      } else if (scoreRes.score >= 40) {
        badgeClass = 'ws-badge-fair';
        levelLabel = 'Fair Match';
      }

      var badgeHtml = '<span class="compatible-badge ' + badgeClass + '" style="font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;">🎯 ' + levelLabel + '</span>';

      return '<a href="' + WS.toAppPath('/pages/product.html?id=' + esc(p._id)) + '" class="compatible-product-card" style="background:#ffffff; color:#1e293b; border:1px solid #e2e8f0; border-radius:12px; padding:16px; display:flex; flex-direction:column; gap:12px; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05); transition:all 0.2s ease; text-decoration:none;">' +
        '<div style="width:100%; aspect-ratio:1; border-radius:8px; overflow:hidden; background:#f8fafc; display:flex; align-items:center; justify-content:center; position:relative;">' +
          (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="' + esc(p.name) + '" style="width:100%; height:100%; object-fit:cover;">' : '<span style="font-size:40px;">🛍️</span>') +
          '<span style="position:absolute; top:8px; right:8px; background:rgba(15,23,42,0.85); color:#fff; font-size:10px; font-weight:800; padding:3px 6px; border-radius:4px; backdrop-filter:blur(4px);">' + scoreRes.score + ' pts</span>' +
        '</div>' +
        '<div style="display:flex; flex-direction:column; gap:4px; flex-grow:1;">' +
          badgeHtml +
          '<h4 class="compatible-product-name" style="font-size:14px; font-weight:700; color:#0f172a; margin:0; line-height:1.4; height:40px; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">' + esc(p.name) + '</h4>' +
        '</div>' +
        '<div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #f1f5f9; padding-top:12px; margin-top:4px;">' +
          '<span class="compatible-product-price" style="font-size:15px; font-weight:800; color:#0ea5e9;">' + displayPrice + '</span>' +
          '<button class="compatible-add-btn" data-id="' + esc(p._id) + '" style="background:#0ea5e9; border:none; color:#fff; width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; font-weight:700; font-size:14px; transition:background 0.2s;" type="button" onmouseover="this.style.background=\'#0284c7\'" onmouseout="this.style.background=\'#0ea5e9\'">+</button>' +
        '</div>' +
      '</a>';
    }).join('');

    // Bind add to cart for buttons in this grid
    bindCart(grid);
  }

  function renderWeatherAdvicePanel(scoredProducts, weatherData) {
    var WS = global.WS;
    var adviceContainer = document.getElementById('weatherAdviceContainer');
    if (!adviceContainer) return;

    var tag = weatherData.weatherTag || 'all';
    
    // 1. Lời khuyên động và vật dụng khuyên dùng dựa theo tag thời tiết
    var adviceMap = {
      rain: {
        icon: '☔',
        desc: 'Hôm nay trời có khả năng mưa giông ẩm ướt. Bạn nên mang theo các vật dụng chống nước khi ra ngoài, đi giày có độ bám tốt để tránh trơn trượt và chú ý cẩn thận khi lái xe dưới trời mưa lớn.',
        items: ['☔ Áo mưa chống thấm nước siêu nhẹ', '☔ Ô (dù) gấp gọn bỏ túi tiện lợi', '☔ Giày chống nước / Bao bọc giày đi mưa', '☔ Túi chống nước bảo vệ điện thoại']
      },
      cold: {
        icon: '🧥',
        desc: 'Nhiệt độ ngoài trời đang xuống thấp, trời lạnh buốt. Hãy ưu tiên trang phục giữ nhiệt nhiều lớp, giữ ấm vùng cổ họng và tay chân để bảo vệ sức khỏe hệ hô hấp.',
        items: ['🧥 Áo khoác phao giữ ấm cản gió', '🧣 Khăn len cashmere quàng cổ', '🧤 Găng tay giữ ấm cơ thể', '🧦 Tất len dày giữ nhiệt chân']
      },
      sunny: {
        icon: '☀️',
        desc: 'Tiết trời nắng ráo và chỉ số tia cực tím (UV) đang rất cao. Vui lòng bôi kem chống nắng đầy đủ, hạn chế tiếp xúc trực tiếp dưới ánh nắng gay gắt vào các giờ cao điểm và bổ sung nhiều nước uống.',
        items: ['☀️ Kem chống nắng vật lý SPF 50+', '🕶️ Kính mát phân cực bảo vệ mắt', '🧢 Mũ rộng vành / Nón bucket che nắng', '🧴 Xịt khoáng hạ nhiệt da tức thì']
      },
      windy: {
        icon: '💨',
        desc: 'Thời tiết nhiều gió lớn cuốn theo nhiều bụi mịn ngoài đường. Nên trang bị các phụ kiện chắn gió và khẩu trang lọc bụi mịn chuyên dụng để bảo vệ đường hô hấp và mắt.',
        items: ['🧥 Áo khoác gió windbreaker chắn gió', '😷 Khẩu trang lọc bụi mịn N95 chuyên dụng', '🕶️ Kính bảo hộ cản gió và bụi']
      },
      all: {
        icon: '👕',
        desc: 'Điều kiện thời tiết hôm nay cực kỳ mát mẻ, trong lành và thuận lợi cho mọi hoạt động thể thao ngoài trời. Bạn chỉ cần mặc trang phục thoải mái, năng động và đem theo bình nước cá nhân.',
        items: ['👕 Trang phục chất liệu mát mẻ', '👟 Giày chạy bộ / Giày thể thao êm ái', '🎒 Bình nước giữ nhiệt bổ sung nước']
      }
    };

    var advice = adviceMap[tag] || adviceMap['all'];

    var iconEl = document.getElementById('waIcon');
    var descEl = document.getElementById('waDescription');
    var listEl = document.getElementById('waItemsList');
    var prodGrid = document.getElementById('waProductsGrid');

    if (iconEl) iconEl.textContent = advice.icon;
    if (descEl) descEl.textContent = advice.desc;
    if (listEl) {
      listEl.innerHTML = advice.items.map(function (item) {
        return '<li style="margin-bottom: 4px;">' + esc(item) + '</li>';
      }).join('');
    }

    // 2. Tìm Top 3 sản phẩm thực tế phù hợp nhất từ DB để hiển thị
    var suitableProducts = scoredProducts.filter(function (p) {
      return p.weatherTags && (p.weatherTags.indexOf(tag) !== -1 || p.weatherTags.indexOf('all') !== -1);
    }).slice(0, 3);

    // Nếu không tìm thấy sản phẩm nào có tag thích hợp, lấy top 3 sản phẩm điểm cao nhất
    if (suitableProducts.length < 3) {
      suitableProducts = scoredProducts.slice(0, 3);
    }

    if (prodGrid) {
      if (!suitableProducts.length) {
        prodGrid.innerHTML = '<p style="color:#64748b;font-size:12px;grid-column:1/-1;text-align:center;">Chưa có sản phẩm đề xuất phù hợp.</p>';
        return;
      }

      prodGrid.innerHTML = suitableProducts.map(function (p) {
        var price = p.salePrice || p.price;
        var imgSrc = p.images && p.images[0] ? WS.resolveImgSrc(p.images[0]) : '';
        var displayPrice = WS.formatPrice ? WS.formatPrice(price) : price + '₫';
        
        return '<a href="' + WS.toAppPath('/pages/product.html?id=' + esc(p._id)) + '" style="display:flex; flex-direction:column; gap:6px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:8px; text-decoration:none; transition:all 0.2s;" onmouseover="this.style.borderColor=\'#0ea5e9\'; this.style.boxShadow=\'0 2px 8px rgba(0,0,0,0.05)\'" onmouseout="this.style.borderColor=\'#e2e8f0\'; this.style.boxShadow=\'none\'">' +
          '<div style="width:100%; aspect-ratio:1; border-radius:6px; overflow:hidden; background:#ffffff; display:flex; align-items:center; justify-content:center;">' +
            (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="' + esc(p.name) + '" style="width:100%; height:100%; object-fit:cover;">' : '🛍️') +
          '</div>' +
          '<div style="font-size:11px; font-weight:700; color:#0f172a; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin:0;" title="' + esc(p.name) + '">' + esc(p.name) + '</div>' +
          '<div style="font-size:11px; font-weight:800; color:#0ea5e9;">' + displayPrice + '</div>' +
        '</a>';
      }).join('');
    }
  }

  function renderEmptyRecommendations() {
    var grid = document.getElementById('smartProductsGrid');
    if (grid) grid.innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:8px 0;grid-column: 1 / -1;text-align:center;">Không thể tải sản phẩm đề xuất.</p>';
    var adviceContainer = document.getElementById('weatherAdviceContainer');
    if (adviceContainer) {
      var descEl = document.getElementById('waDescription');
      if (descEl) descEl.textContent = 'Không có kết nối backend hoặc lỗi dữ liệu thời tiết.';
    }
  }

  // ── Weather Insights Center Logic (Phase 8) ───────────────────
  function estimateUVI(weatherId, temp) {
    var hour = new Date().getHours();
    if (hour < 6 || hour > 18) return 0;
    
    var baseUV = 10 - Math.abs(hour - 12) * 1.5;
    if (baseUV < 0) baseUV = 0;
    
    var factor = 1.0;
    if (weatherId >= 200 && weatherId < 600) {
      factor = 0.15; // Mưa dông âm u
    } else if (weatherId >= 600 && weatherId < 700) {
      factor = 0.2;  // Tuyết / lạnh âm u
    } else if (weatherId >= 700 && weatherId < 800) {
      factor = 0.4;  // Sương mù/khói bụi
    } else if (weatherId > 800) {
      factor = 0.65; // Nhiều mây
    }
    
    if (temp > 34) baseUV += 1;
    var finalUV = Math.round(baseUV * factor * 10) / 10;
    return Math.min(Math.max(finalUV, 0), 12);
  }

  function calculateOutdoorScore(temp, humidity, wind, weatherId) {
    var score = 100;
    
    if (temp < 20) {
      score -= (20 - temp) * 2.5;
    } else if (temp > 28) {
      score -= (temp - 28) * 3;
    }
    
    if (humidity < 45) {
      score -= (45 - humidity) * 0.5;
    } else if (humidity > 65) {
      score -= (humidity - 65) * 0.8;
    }
    
    if (wind > 15) {
      score -= (wind - 15) * 1.5;
    } else if (wind < 5) {
      score -= 5;
    }
    
    if (weatherId >= 200 && weatherId < 600) {
      score -= 60;
    } else if (weatherId >= 600 && weatherId < 700) {
      score -= 50;
    }
    
    score = Math.round(score);
    return Math.min(Math.max(score, 0), 100);
  }

  function calculateLaundryScore(temp, humidity, wind, weatherId) {
    if (weatherId >= 200 && weatherId < 600) return 0;
    
    var score = 100;
    
    if (humidity > 50) {
      score -= (humidity - 50) * 1.2;
    }
    
    if (temp < 30) {
      score -= (30 - temp) * 1.5;
    }
    
    if (wind < 8) {
      score -= (8 - wind) * 2;
    } else if (wind > 25) {
      score -= (wind - 25) * 1;
    }
    
    if (weatherId > 800) {
      score -= 15;
    }
    
    score = Math.round(score);
    return Math.min(Math.max(score, 0), 100);
  }

  function calculateComfortIndex(feelsLike, humidity) {
    var score = 100;
    
    if (feelsLike < 22) {
      score -= (22 - feelsLike) * 3.5;
    } else if (feelsLike > 26) {
      score -= (feelsLike - 26) * 4;
    }
    
    if (humidity < 50) {
      score -= (50 - humidity) * 0.8;
    } else if (humidity > 60) {
      score -= (humidity - 60) * 1.0;
    }
    
    if (feelsLike > 35 || feelsLike < 12) {
      score -= 15;
    }
    
    score = Math.round(score);
    return Math.min(Math.max(score, 0), 100);
  }

  function renderWeatherInsights(w) {
    var temp = w.temp != null ? w.temp : 25;
    var feelsLike = w.feelsLike != null ? w.feelsLike : temp;
    var humidity = w.humidity != null ? w.humidity : 50;
    var wind = w.windSpeed != null ? w.windSpeed : 0;
    var weatherId = w.weatherId || 800;

    // 1. UV Index
    var uvi = w.uvi != null ? w.uvi : estimateUVI(weatherId, temp);
    setText('iwUVVal', uvi);
    var uvBadge = document.getElementById('iwUVBadge');
    var uvDesc = document.getElementById('iwUVDesc');
    if (uvBadge && uvDesc) {
      uvBadge.className = 'iw-badge';
      if (uvi < 3) {
        uvBadge.textContent = 'Low';
        uvBadge.classList.add('bg-low');
        uvDesc.textContent = 'An toàn. Bầu trời dịu mát, không cần che chắn đặc biệt.';
      } else if (uvi < 6) {
        uvBadge.textContent = 'Moderate';
        uvBadge.classList.add('bg-mod');
        uvDesc.textContent = 'Trung bình. Nên đội mũ và đeo kính râm khi ra đường.';
      } else if (uvi < 8) {
        uvBadge.textContent = 'High';
        uvBadge.classList.add('bg-high');
        uvDesc.textContent = 'Nắng gắt. Bắt buộc dùng kem chống nắng SPF 30+, đội mũ rộng vành.';
      } else if (uvi < 11) {
        uvBadge.textContent = 'Very High';
        uvBadge.classList.add('bg-veryhigh');
        uvDesc.textContent = 'Rất gắt. Hạn chế tiếp xúc trực tiếp từ 11h-15h. Mặc áo khoác chống nắng.';
      } else {
        uvBadge.textContent = 'Extreme';
        uvBadge.classList.add('bg-extreme');
        uvDesc.textContent = 'Cực độ nguy hiểm. Tránh hoạt động ngoài trời nắng để bảo vệ da toàn diện.';
      }
    }

    // 2. Outdoor Score
    var outdoorScore = calculateOutdoorScore(temp, humidity, wind, weatherId);
    setText('iwOutdoorVal', outdoorScore);
    var outdoorProgress = document.getElementById('iwOutdoorProgress');
    var outdoorDesc = document.getElementById('iwOutdoorDesc');
    if (outdoorProgress && outdoorDesc) {
      outdoorProgress.style.width = outdoorScore + '%';
      outdoorProgress.className = 'iw-progress-fill ' + (outdoorScore >= 80 ? 'bg-success' : outdoorScore >= 40 ? 'bg-warning' : 'bg-danger');
      if (outdoorScore >= 80) {
        outdoorDesc.textContent = 'Thời tiết tuyệt vời! Rất thích hợp để picnic, chạy bộ hoặc dã ngoại ngoài trời.';
      } else if (outdoorScore >= 40) {
        outdoorDesc.textContent = 'Khá thích hợp. Nên chuẩn bị thêm ô hoặc áo mỏng đề phòng gió máy đột ngột.';
      } else {
        outdoorDesc.textContent = 'Không khuyến khích dã ngoại ngoài trời lúc này do thời tiết khắc nghiệt.';
      }
    }

    // 3. Laundry Score
    var laundryScore = calculateLaundryScore(temp, humidity, wind, weatherId);
    setText('iwLaundryVal', laundryScore);
    var laundryProgress = document.getElementById('iwLaundryProgress');
    var laundryDesc = document.getElementById('iwLaundryDesc');
    if (laundryProgress && laundryDesc) {
      laundryProgress.style.width = laundryScore + '%';
      laundryProgress.className = 'iw-progress-fill ' + (laundryScore >= 75 ? 'bg-info' : laundryScore >= 35 ? 'bg-warning' : 'bg-danger');
      if (laundryScore === 0) {
        laundryDesc.textContent = 'Không thể phơi đồ ngoài trời lúc này vì trời đang đổ mưa giông.';
      } else if (laundryScore >= 80) {
        laundryDesc.textContent = 'Lý tưởng! Nắng ấm và gió thông thoáng giúp quần áo khô cực kỳ nhanh.';
      } else if (laundryScore >= 40) {
        laundryDesc.textContent = 'Tốc độ khô vừa phải. Hãy phơi ở nơi thoáng gió nhất để giữ mùi thơm.';
      } else {
        laundryDesc.textContent = 'Quần áo phơi sẽ lâu khô do độ ẩm không khí quá cao hoặc thiếu nắng.';
      }
    }

    // 4. Comfort Index
    var comfortIndex = calculateComfortIndex(feelsLike, humidity);
    setText('iwComfortVal', comfortIndex);
    var comfortProgress = document.getElementById('iwComfortProgress');
    var comfortDesc = document.getElementById('iwComfortDesc');
    if (comfortProgress && comfortDesc) {
      comfortProgress.style.width = comfortIndex + '%';
      comfortProgress.className = 'iw-progress-fill ' + (comfortIndex >= 80 ? 'bg-success' : comfortIndex >= 50 ? 'bg-warning' : 'bg-danger');
      if (comfortIndex >= 85) {
        comfortDesc.textContent = 'Cực kỳ dễ chịu! Nhiệt độ cảm nhận lý tưởng và độ ẩm cân bằng hoàn hảo.';
      } else if (comfortIndex >= 60) {
        comfortDesc.textContent = 'Khá dễ chịu. Không khí thoáng mát nhẹ nhàng cho các hoạt động thường nhật.';
      } else if (feelsLike > 30) {
        comfortDesc.textContent = 'Hơi oi bức. Độ ẩm cao kết hợp nhiệt độ cao tạo cảm giác nóng nực.';
      } else {
        comfortDesc.textContent = 'Hơi se lạnh hoặc quá ẩm ướt. Cảm giác cơ thể không được thoải mái.';
      }
    }
  }

  function translateDescription(desc) {
    if (!desc) return '';
    var translations = {
      'clear sky': 'Trời trong xanh',
      'few clouds': 'Mây thưa',
      'scattered clouds': 'Mây rải rác',
      'broken clouds': 'Mây cụm',
      'overcast clouds': 'Mây u ám',
      'light rain': 'Mưa nhẹ',
      'moderate rain': 'Mưa vừa',
      'heavy intensity rain': 'Mưa lớn',
      'very heavy rain': 'Mưa rất lớn',
      'extreme rain': 'Mưa cực lớn',
      'thunderstorm': 'Mưa dông',
      'snow': 'Tuyết',
      'mist': 'Sương mù',
      'fog': 'Sương mù dày',
      'haze': 'Sương mù nhẹ'
    };
    var lower = desc.toLowerCase();
    if (translations[lower]) {
      return translations[lower];
    }
    return desc.charAt(0).toUpperCase() + desc.slice(1);
  }

  function interpolateHourlyData(rawList) {
    if (!rawList || !rawList.length) return [];
    var nowSec = Math.floor(Date.now() / 1000);
    var result = [];

    for (var i = 0; i < 12; i++) {
      var targetDt = nowSec + i * 3600;

      // Find A and B in rawList such that A.dt <= targetDt <= B.dt
      var A = null;
      var B = null;

      for (var j = 0; j < rawList.length; j++) {
        var item = rawList[j];
        if (item.dt <= targetDt) {
          if (!A || item.dt > A.dt) {
            A = item;
          }
        }
        if (item.dt >= targetDt) {
          if (!B || item.dt < B.dt) {
            B = item;
          }
        }
      }

      // Fallbacks if targetDt is outside the API range
      if (!A && B) A = B;
      if (A && !B) B = A;
      if (!A && !B) continue;

      var interpolated = {};
      interpolated.dt = targetDt;

      if (A.dt === B.dt) {
        interpolated.temp = A.main ? A.main.temp : 0;
        interpolated.humidity = A.main ? A.main.humidity : 0;
        interpolated.windSpeed = A.wind ? A.wind.speed : 0;
        interpolated.weather = A.weather;
      } else {
        var factor = (targetDt - A.dt) / (B.dt - A.dt);
        var aTemp = A.main ? A.main.temp : 0;
        var bTemp = B.main ? B.main.temp : 0;
        var aHum = A.main ? A.main.humidity : 0;
        var bHum = B.main ? B.main.humidity : 0;
        var aWind = A.wind ? A.wind.speed : 0;
        var bWind = B.wind ? B.wind.speed : 0;

        interpolated.temp = aTemp + factor * (bTemp - aTemp);
        interpolated.humidity = aHum + factor * (bHum - aHum);
        interpolated.windSpeed = aWind + factor * (bWind - aWind);

        // Weather state: pick closest one
        if (factor < 0.5) {
          interpolated.weather = A.weather;
        } else {
          interpolated.weather = B.weather;
        }
      }

      result.push({
        dt: interpolated.dt,
        main: {
          temp: Math.round(interpolated.temp),
          humidity: Math.round(interpolated.humidity)
        },
        wind: {
          speed: interpolated.windSpeed
        },
        weather: interpolated.weather
      });
    }

    return result;
  }

  // ── 24H Weather Timeline Render (Phase 8 - Enhanced) ───────────
  function render24HTimeline(hourlyData) {
    var container = document.getElementById('timelineScrollContainer');
    if (!container) return;

    if (!hourlyData || !hourlyData.length) {
      container.innerHTML = '<p style="color:var(--text-3);font-size:13px;padding:8px 0;text-align:center;width:100%;">Không có dữ liệu dự báo giờ.</p>';
      return;
    }

    var interpolatedList = interpolateHourlyData(hourlyData);
    var WS = global.WS;

    container.innerHTML = interpolatedList.map(function (h, idx) {
      var isNow = idx === 0;
      var cardClass = 'timeline-card' + (isNow ? ' current-hour' : '');
      
      // Convert dt to local hours (HH:MM)
      var date = new Date(h.dt * 1000);
      var hours = String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
      
      var timeHtml = isNow 
        ? '<span class="tl-time is-now">Bây giờ</span><span class="timeline-badge-now">Now</span>'
        : '<span class="tl-time">' + esc(hours) + '</span>';

      var weatherItem = h.weather && h.weather[0] ? h.weather[0] : {};
      var rawDesc = weatherItem.description || '';
      var descVal = translateDescription(rawDesc);
      
      var emoji = (WS && WS.getWeatherEmoji) ? WS.getWeatherEmoji(weatherItem.id) : '⛅';
      var iconHtml = '<span class="tl-icon">' + emoji + '</span>';

      var tempVal = h.main && h.main.temp != null ? Math.round(h.main.temp) : 0;
      var humidityVal = h.main && h.main.humidity != null ? h.main.humidity : 0;
      var windSpeedVal = h.wind && h.wind.speed != null ? Math.round(h.wind.speed * 3.6) : 0;

      return '<div class="' + cardClass + '">' +
        timeHtml +
        iconHtml +
        '<span class="tl-temp">' + tempVal + '°C</span>' +
        '<span class="tl-desc" title="' + esc(descVal) + '">' + esc(descVal) + '</span>' +
        '<div class="tl-extra">' +
          '<div class="tl-extra-item" title="Độ ẩm">💧 ' + humidityVal + '%</div>' +
          '<div class="tl-extra-item" title="Tốc độ gió">💨 ' + windSpeedVal + ' km/h</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function scrollToHash() {
    var hash = global.location.hash;
    if (hash) {
      var targetId = hash.substring(1);
      var target = document.getElementById(targetId);
      if (target) {
        setTimeout(function () {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 150);
      }
    }
  }

  // ── Boot ─────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

}(window));
