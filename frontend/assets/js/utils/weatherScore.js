(function (global) {
  'use strict';

  /**
   * Tính toán điểm phù hợp của sản phẩm với thời tiết hiện tại (0 - 100)
   * @param {Object} product Đối tượng sản phẩm
   * @param {Object} weatherData Dữ liệu thời tiết hiện tại từ OpenWeather
   * @returns {Object} { score, level, verdict, reasons, color, weatherDetails }
   */
  function calculateWeatherScore(product, weatherData) {
    if (!product || !weatherData) {
      return { 
        score: 0, 
        level: '🔴 Poor Match', 
        verdict: 'Chưa có dữ liệu thời tiết', 
        reasons: ['⚠ Không có thông tin sản phẩm hoặc thời tiết'], 
        color: '#64748b' 
      };
    }

    var temp = weatherData.temp != null ? weatherData.temp : 25;
    var humidity = weatherData.humidity != null ? weatherData.humidity : 50;
    var id = weatherData.weatherId || 800;
    var uv = weatherData.uvi || 0;
    var wind = weatherData.windSpeed || 0;

    // 1. Phân loại thời tiết hiện tại của người dùng
    var weatherTag = 'all';
    if (id >= 200 && id < 600) {
      weatherTag = 'rain';
    } else if ((id >= 600 && id < 700) || temp <= 18) {
      weatherTag = 'cold';
    } else if (id === 800 || uv >= 6 || temp >= 32) {
      weatherTag = 'sunny';
    } else if (wind > 25) {
      weatherTag = 'windy';
    } else if (id > 800 && id <= 804) {
      weatherTag = 'cloudy';
    }

    var pTags = product.weatherTags || [];

    // ─── A. Weather Tag Score (Weight: 50% = max 50 points) ───
    var tagScore = 10; // Điểm nền mặc định nếu hoàn toàn lệch
    var hasMatch = false;
    var hasAll = pTags.indexOf('all') !== -1;

    if (pTags.indexOf(weatherTag) !== -1) {
      tagScore = 50;
      hasMatch = true;
    } else if (hasAll) {
      tagScore = 40;
    }

    // ─── B. Temperature Score (Weight: 30% = max 30 points) ───
    var tempScore = 30;
    var isSunnyProduct = pTags.indexOf('sunny') !== -1;
    var isRainProduct = pTags.indexOf('rain') !== -1;
    var isColdProduct = pTags.indexOf('cold') !== -1;

    if (isSunnyProduct) {
      // Dành cho thời tiết nắng nóng (lý tưởng: 20°C - 40°C)
      if (temp < 20) {
        tempScore -= (20 - temp) * 2;
      } else if (temp > 40) {
        tempScore -= (temp - 40) * 1.5;
      }
    } else if (isRainProduct) {
      // Dành cho thời tiết mưa gió (lý tưởng: 18°C - 30°C)
      if (temp < 18) {
        tempScore -= (18 - temp) * 2;
      } else if (temp > 30) {
        tempScore -= (temp - 30) * 2;
      }
    } else if (isColdProduct) {
      // Dành cho thời tiết lạnh giá (lý tưởng: 0°C - 20°C)
      if (temp < 0) {
        tempScore -= (0 - temp) * 2;
      } else if (temp > 20) {
        tempScore -= (temp - 20) * 2;
      }
    } else {
      // Dòng sản phẩm thường ngày/All (lý tưởng: 15°C - 30°C)
      if (temp < 15) {
        tempScore -= (15 - temp) * 1.5;
      } else if (temp > 30) {
        tempScore -= (temp - 30) * 1.5;
      }
    }
    if (tempScore < 0) tempScore = 0;

    // ─── C. Humidity Score (Weight: 20% = max 20 points) ───
    var humScore = 20;
    var humPenalty = 0.25; // 0.25 điểm phạt cho mỗi 1% lệch độ ẩm (mềm mượt hơn)

    if (isRainProduct) {
      // Sản phẩm đi mưa cần độ ẩm cao để tối ưu bảo vệ (lý tưởng >= 70%)
      if (humidity < 70) {
        humScore -= (70 - humidity) * humPenalty;
      }
    } else if (isSunnyProduct) {
      // Sản phẩm đi nắng cần khô ráo thông thoáng (lý tưởng <= 60%)
      if (humidity > 60) {
        humScore -= (humidity - 60) * humPenalty;
      }
    } else if (isColdProduct) {
      // Sản phẩm giữ ấm hoạt động tốt ở độ ẩm vừa phải (lý tưởng 40% - 70%)
      if (humidity < 40) {
        humScore -= (40 - humidity) * humPenalty;
      } else if (humidity > 70) {
        humScore -= (humidity - 70) * humPenalty;
      }
    } else {
      // Sản phẩm thường ngày hoạt động tốt ở độ ẩm cân đối (lý tưởng 45% - 65%)
      if (humidity < 45) {
        humScore -= (45 - humidity) * 0.15;
      } else if (humidity > 65) {
        humScore -= (humidity - 65) * 0.15;
      }
    }
    if (humScore < 0) humScore = 0;

    // ─── Tính toán điểm tổng hợp ───
    var finalScore = Math.round(tagScore + tempScore + humScore);
    if (finalScore > 100) finalScore = 100;
    if (finalScore < 0) finalScore = 0;

    // ─── Trạng thái Match trực quan ───
    var level = 'Không phù hợp';
    var ratingEmoji = '🔴';
    if (finalScore >= 90) {
      level = 'Cực kỳ phù hợp';
      ratingEmoji = '🟢';
    } else if (finalScore >= 70) {
      level = 'Rất phù hợp';
      ratingEmoji = '🟡';
    } else if (finalScore >= 40) {
      level = 'Khá phù hợp';
      ratingEmoji = '🟠';
    }

    // ─── Weather Verdict động ───
    var verdict = '';
    if (weatherTag === 'sunny') {
      verdict = '🌤 Hoàn hảo cho thời tiết nắng nóng hôm nay';
    } else if (weatherTag === 'rain') {
      verdict = '🌧 Khuyên dùng vì trời có thể mưa';
    } else if (weatherTag === 'cold') {
      verdict = '❄ Lựa chọn lý tưởng cho ngày lạnh giá';
    } else if (weatherTag === 'windy') {
      verdict = '💨 Thích hợp cho điều kiện nhiều gió hôm nay';
    } else if (weatherTag === 'cloudy') {
      verdict = '🌤 Lựa chọn tốt cho ngày nhiều mây hôm nay';
    } else {
      verdict = '🌤 Lựa chọn tuyệt vời cho thời tiết hôm nay';
    }

    // ─── Phân tích lý do (Reasons) ───
    var reasons = [];
    
    // Lý do 1: Sự tương thích của weather tags
    if (hasMatch) {
      if (weatherTag === 'sunny') {
        reasons.push('✔ Thiết kế tối ưu bảo vệ cơ thể khi trời nắng nóng');
      } else if (weatherTag === 'rain') {
        reasons.push('✔ Chất liệu chống thấm nước hiệu quả dưới trời mưa');
      } else if (weatherTag === 'cold') {
        reasons.push('✔ Cấu trúc giữ nhiệt cao cấp cản lạnh hiệu quả');
      } else {
        reasons.push('✔ Sản phẩm rất phù hợp với kiểu thời tiết hôm nay');
      }
    } else if (hasAll) {
      reasons.push('✔ Kiểu dáng đa năng, thoải mái khi dùng thường ngày');
    } else {
      reasons.push('⚠ Sản phẩm không được thiết kế chuyên dụng cho thời tiết này');
    }

    // Lý do 2: Sự tương thích của nhiệt độ
    if (isSunnyProduct) {
      if (temp >= 20 && temp <= 40) {
        reasons.push('✔ Nhiệt độ ngoài trời ấm áp (' + Math.round(temp) + '°C) lý tưởng cho sản phẩm');
      } else if (temp < 20) {
        reasons.push('❌ Nhiệt độ ngoài trời hơi lạnh so với thiết kế mát mẻ');
      } else {
        reasons.push('⚠ Nhiệt độ môi trường cực kỳ gay gắt, hãy chú ý chống nắng');
      }
    } else if (isRainProduct) {
      if (temp >= 18 && temp <= 30) {
        reasons.push('✔ Nhiệt độ mát mẻ (' + Math.round(temp) + '°C) thuận lợi để mang đồ đi mưa');
      } else {
        reasons.push('⚠ Nhiệt độ ngoài trời không tối ưu cho điều kiện đi mưa');
      }
    } else if (isColdProduct) {
      if (temp >= 0 && temp <= 20) {
        reasons.push('✔ Nhiệt độ ngoài trời lạnh (' + Math.round(temp) + '°C) lý tưởng để mặc đồ giữ ấm');
      } else if (temp > 20) {
        reasons.push('❌ Nhiệt độ ngoài trời ấm áp, không cần thiết phải dùng đồ giữ ấm');
      } else {
        reasons.push('⚠ Nhiệt độ cực lạnh dưới đóng băng, cần trang bị thêm áo khoác dày');
      }
    } else {
      if (temp >= 15 && temp <= 30) {
        reasons.push('✔ Nhiệt độ ngoài trời vừa phải (' + Math.round(temp) + '°C) rất dễ chịu');
      } else {
        reasons.push('⚠ Nhiệt độ môi trường khá khắc nghiệt cho đồ thường nhật');
      }
    }

    // Lý do 3: Sự tương thích của độ ẩm
    if (isRainProduct) {
      if (humidity >= 70) {
        reasons.push('✔ Độ ẩm không khí cao (' + humidity + '%), phát huy tối đa màng kháng nước');
      } else {
        reasons.push('⚠ Tiết trời khô ráo (' + humidity + '%), không có độ ẩm cao');
      }
    } else if (isSunnyProduct) {
      if (humidity <= 60) {
        reasons.push('✔ Tiết trời khô thoáng (' + humidity + '%), tối ưu thoát mồ hôi');
      } else {
        reasons.push('❌ Độ ẩm môi trường cao (' + humidity + '%), có thể gây cảm giác bí bách');
      }
    } else if (isColdProduct) {
      if (humidity >= 40 && humidity <= 70) {
        reasons.push('✔ Độ ẩm không khí cân bằng (' + humidity + '%), hỗ trợ giữ ấm thoải mái');
      } else {
        reasons.push('⚠ Độ ẩm môi trường nằm ngoài khoảng tối ưu cho vải giữ nhiệt');
      }
    } else {
      if (humidity >= 45 && humidity <= 65) {
        reasons.push('✔ Độ ẩm lý tưởng (' + humidity + '%), mang lại cảm giác thông thoáng');
      } else {
        reasons.push('⚠ Độ ẩm không khí lệch ngoài khoảng cân bằng thông thường');
      }
    }

    // ─── Accent Color theo Weather ───
    var color = '#64748b'; // Mặc định: Slate Grey (Cloudy)
    if (weatherTag === 'sunny') {
      color = '#f59e0b'; // Amber/Orange
    } else if (weatherTag === 'rain') {
      color = '#0ea5e9'; // Sky Blue
    } else if (weatherTag === 'cold') {
      color = '#8b5cf6'; // Purple
    }

    return {
      score: finalScore,
      level: ratingEmoji + ' ' + level,
      verdict: verdict,
      reasons: reasons,
      color: color,
      weatherDetails: {
        temp: Math.round(temp),
        humidity: humidity,
        uv: uv,
        weatherTag: weatherTag
      }
    };
  }

  global.WS = global.WS || {};
  global.WS.calculateWeatherScore = calculateWeatherScore;

}(typeof window !== 'undefined' ? window : global));
