(function (global) {
  'use strict';

  var CITIES = [
    { displayName: 'Hà Nội',          apiName: 'Ha Noi',           lat: 21.0285, lon: 105.8542 },
    { displayName: 'Hải Phòng',        apiName: 'Hai Phong',        lat: 20.8449, lon: 106.6881 },
    { displayName: 'Huế',              apiName: 'Hue',              lat: 16.4637, lon: 107.5909 },
    { displayName: 'Đà Nẵng',          apiName: 'Da Nang',          lat: 16.0544, lon: 108.2022 },
    { displayName: 'Nha Trang',        apiName: 'Nha Trang',        lat: 12.2388, lon: 109.1967 },
    { displayName: 'TP Hồ Chí Minh',   apiName: 'Ho Chi Minh City', lat: 10.8231, lon: 106.6297 },
    { displayName: 'Cần Thơ',          apiName: 'Can Tho',          lat: 10.0452, lon: 105.7469 },
    { displayName: 'Quần đảo Hoàng Sa (Việt Nam) 🇻🇳', apiName: '',         lat: 16.5000, lon: 112.0000 },
    { displayName: 'Quần đảo Trường Sa (Việt Nam) 🇻🇳', apiName: '',         lat: 8.6300, lon: 111.9100 }
  ];

  var map;

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function init() {
    var WS = global.WS;
    if (!WS || typeof WS.getCurrentWeather !== 'function') {
      console.error('[vietnam-weather-map.js] WS.getCurrentWeather API helper not loaded.');
      return;
    }

    // Initialize Leaflet map focused on Vietnam (mainland and islands)
    map = L.map('weather-map', {
      zoomControl: true,
      minZoom: 4,
      maxZoom: 10
    }).setView([14.0, 109.5], 5); // Centered to display Hoang Sa & Truong Sa archipelagos

    // Add CartoDB Voyager No Labels base tile layer (colorful, beautiful, sovereignty-safe)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map);

    // Draw sovereignty zones for Hoang Sa & Truong Sa
    // Hoang Sa group circle
    L.circle([16.5000, 112.0000], {
      color: 'rgba(218, 37, 29, 0.6)',
      fillColor: '#da251d',
      fillOpacity: 0.1,
      weight: 1.5,
      dashArray: '4, 4',
      radius: 90000 // 90 km radius
    }).addTo(map)
      .bindTooltip("Quần đảo Hoàng Sa (Việt Nam)", { permanent: false, direction: "top" });

    // Truong Sa group circle
    L.circle([8.6300, 111.9100], {
      color: 'rgba(218, 37, 29, 0.6)',
      fillColor: '#da251d',
      fillOpacity: 0.1,
      weight: 1.5,
      dashArray: '4, 4',
      radius: 130000 // 130 km radius
    }).addTo(map)
      .bindTooltip("Quần đảo Trường Sa (Việt Nam)", { permanent: false, direction: "top" });

    loadWeatherData();
  }

  function loadWeatherData() {
    var WS = global.WS;
    
    // Fetch current weather for all cities/islands concurrently using coordinates or names
    var promises = CITIES.map(function (c) {
      var queryParams = (c.lat && c.lon) ? { lat: c.lat, lon: c.lon } : { city: c.apiName };
      return WS.getCurrentWeather(queryParams)
        .then(function (res) {
          if (res && res.success && res.weather) {
            return Object.assign({}, c, { weather: res.weather });
          }
          return Object.assign({}, c, { weather: null });
        })
        .catch(function () {
          return Object.assign({}, c, { weather: null });
        });
    });

    Promise.all(promises).then(function (results) {
      results.forEach(function (cityData) {
        if (cityData.weather) {
          createCityMarker(cityData);
        } else {
          console.warn('Could not load weather for city:', cityData.displayName);
        }
      });
    });
  }

  function createCityMarker(data) {
    var WS = global.WS;
    var w = data.weather;
    var temp = w.temp != null ? w.temp : 25;
    var weatherId = w.weatherId || 800;
    var humidity = w.humidity || 50;
    var wind = w.windSpeed || 0;
    
    // Get emoji
    var emoji = WS.getWeatherEmoji ? WS.getWeatherEmoji(weatherId) : '⛅';
    
    // Determine color class based on temperature
    var colorClass = 'marker-comfort';
    if (temp > 30) {
      colorClass = 'marker-hot';
    } else if (temp < 20) {
      colorClass = 'marker-cold';
    }

    // Dynamic AQI calculation
    var aqiVal = 2;
    var aqiLabel = 'Tốt';
    if (weatherId >= 200 && weatherId < 600) {
      aqiVal = 1;
      aqiLabel = 'Rất tốt';
    } else if (weatherId >= 700 && weatherId < 800) {
      aqiVal = 4;
      aqiLabel = 'Kém';
    } else if (wind > 20) {
      aqiVal = 3;
      aqiLabel = 'Trung bình';
    }

    // Recommendations based on weatherTag
    var tag = w.weatherTag || 'all';
    var recommendations = ['👕 Trang phục nhẹ', '👟 Giày thể thao', '🎒 Bình nước'];
    if (tag === 'rain') {
      recommendations = ['☔ Áo mưa', '☔ Ô (dù)', '☔ Giày chống nước'];
    } else if (tag === 'cold') {
      recommendations = ['🧥 Áo khoác', '🧣 Khăn len', '🧤 Găng tay'];
    } else if (tag === 'sunny') {
      recommendations = ['🕶️ Kính râm', '👕 Áo chống nắng', '☀️ Kem chống nắng'];
    }

    // Create DivIcon for direct map visualization (emoji + temp, special label with SVG flag for VN islands)
    var isIsland = data.displayName.indexOf('Hoàng Sa') !== -1 || data.displayName.indexOf('Trường Sa') !== -1;
    
    var vnFlagSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" style="width:16px; height:11px; margin-right:6px; border-radius:2px; vertical-align:middle; display:inline-block; box-shadow: 0 1px 2px rgba(0,0,0,0.15);">' +
      '<rect width="30" height="20" fill="#da251d"/>' +
      '<polygon points="15,4 16.2,8.5 20.8,8.5 17.1,11.3 18.5,15.8 15,13 11.5,15.8 12.9,11.3 9.2,8.5 13.8,8.5" fill="#ffff00"/>' +
    '</svg>';

    var textToShow = isIsland
      ? (data.displayName.indexOf('Hoàng Sa') !== -1 ? vnFlagSvg + 'Hoàng Sa ' + emoji + ' ' + temp + '°C' : vnFlagSvg + 'Trường Sa ' + emoji + ' ' + temp + '°C')
      : emoji + ' ' + temp + '°C';

    var iconHtml = '<div class="custom-map-marker ' + colorClass + '">' + textToShow + '</div>';
    var customIcon = L.divIcon({
      html: iconHtml,
      className: 'custom-leaflet-icon',
      iconSize: isIsland ? [175, 32] : [80, 32],
      iconAnchor: isIsland ? [87, 16] : [40, 16]
    });

    // Create Popup HTML
    var popupHtml = 
      '<div class="map-popup-container">' +
        '<h4 style="font-size:14px; font-weight:800; color:#0f172a; margin:0 0 6px 0;">' + esc(data.displayName) + '</h4>' +
        '<div style="font-size:22px; font-weight:800; color:#0ea5e9; margin-bottom:8px;">' + temp + '°C</div>' +
        '<div style="font-size:12px; display:flex; flex-direction:column; gap:4px; margin-bottom:12px; color:#475569;">' +
          '<div>💧 Độ ẩm: <strong>' + humidity + '%</strong></div>' +
          '<div>💨 Tốc độ gió: <strong>' + wind + ' km/h</strong></div>' +
          '<div>🌿 Chỉ số bụi AQI: <strong>' + aqiVal + ' (' + aqiLabel + ')</strong></div>' +
        '</div>' +
        '<div style="border-top:1px solid #f1f5f9; padding-top:8px;">' +
          '<div style="font-size:10px; font-weight:700; color:#94a3b8; text-transform:uppercase; margin-bottom:6px; letter-spacing:0.5px;">Khuyên dùng hôm nay:</div>' +
          '<div style="display:flex; flex-direction:column; gap:4px; margin-bottom:10px;">' +
            recommendations.map(function(r) {
              return '<span style="font-size:11px; font-weight:600; color:#334155;">' + esc(r) + '</span>';
            }).join('') +
          '</div>' +
          '<a href="' + WS.toAppPath('/pages/shop.html?tag=' + tag) + '" style="display:block; text-align:center; background:#0ea5e9; color:#fff; font-weight:700; font-size:11px; padding:6px 10px; border-radius:6px; text-decoration:none; transition:background 0.2s;" onmouseover="this.style.background=\'#0284c7\'" onmouseout="this.style.background=\'#0ea5e9\'">Gợi ý mua sắm →</a>' +
        '</div>' +
      '</div>';

    // Add marker to map
    var marker = L.marker([data.lat, data.lon], { icon: customIcon });
    
    // Bring island markers to the very top so they are never covered by overlapping city markers
    if (isIsland) {
      marker.setZIndexOffset(1000);
    }

    marker.addTo(map)
      .bindPopup(popupHtml, {
        closeButton: true,
        offset: L.point(0, -10)
      });
  }

  // Boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

}(window));
