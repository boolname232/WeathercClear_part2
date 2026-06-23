const axios = require("axios");

const BASE_URL = process.env.OPENWEATHER_BASE_URL;
const API_KEY  = process.env.OPENWEATHER_API_KEY;

// ─── Map weatherId + temp → weatherTag nội bộ ──────────────
// Tham khảo: https://openweathermap.org/weather-conditions
const getWeatherTag = (weatherId, temp) => {
  // 2xx: Thunderstorm
  if (weatherId >= 200 && weatherId < 300) return "rain";

  // 3xx: Drizzle
  if (weatherId >= 300 && weatherId < 400) return "rain";

  // 5xx: Rain
  if (weatherId >= 500 && weatherId < 600) return "rain";

  // 6xx: Snow → cold
  if (weatherId >= 600 && weatherId < 700) return "cold";

  // 7xx: Atmosphere (fog, mist, haze...)
  if (weatherId >= 700 && weatherId < 800) return "windy";

  // 800: Clear sky — phân loại theo nhiệt độ
  if (weatherId === 800) {
    if (temp > 30) return "sunny";  // Nắng nóng
    if (temp < 18) return "cold";   // Trời lạnh
    return "all";                   // Thời tiết dễ chịu
  }

  // 80x: Cloudy
  if (weatherId > 800) {
    if (temp < 22) return "cold";
    return "windy";
  }

  return "all";
};

// ─── Gợi ý trang phục/đồ dùng theo tag ─────────────────────
const getSuggestions = (tag) => {
  const map = {
    rain:  ["Mang theo ô hoặc áo mưa", "Đi giày chống thấm nước", "Tránh ra ngoài khi mưa lớn"],
    sunny: ["Bôi kem chống nắng SPF 50+", "Đội mũ hoặc đeo kính mát", "Uống nhiều nước, tránh nắng gắt 11h-15h"],
    cold:  ["Mặc áo khoác hoặc áo len", "Quàng khăn và đeo găng tay", "Uống nước ấm, giữ ấm cơ thể"],
    windy: ["Mặc áo khoác gió", "Tránh vùng trống trải", "Cố định đồ vật ngoài trời"],
    all:   ["Thời tiết dễ chịu, phù hợp mọi hoạt động ngoài trời"],
  };
  return map[tag] || map["all"];
};

// ─────────────────────────────────────────────────────────────
// Lấy thời tiết hiện tại theo tên thành phố
// ─────────────────────────────────────────────────────────────
const getCurrentWeatherByCity = async (city) => {
  const cleanCity = city.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g, 'd');
  if (cleanCity.includes("hoang sa") || cleanCity.includes("pattle island") || cleanCity.includes("sansha")) {
    return getCurrentWeatherByCoords(16.5000, 112.0000);
  }
  if (cleanCity.includes("truong sa") || cleanCity.includes("spratly")) {
    return getCurrentWeatherByCoords(8.6300, 111.9100);
  }

  const { data } = await axios.get(`${BASE_URL}/weather`, {
    params: {
      q:     city,
      appid: API_KEY,
      units: "metric",
      lang:  "vi",
    },
  });

  const weatherId = data.weather[0].id;
  const temp      = Math.round(data.main.temp);
  const tag       = getWeatherTag(weatherId, temp);

  return {
    city:        data.name,
    country:     data.sys.country,
    temp,
    feelsLike:   Math.round(data.main.feels_like),
    tempMin:     Math.round(data.main.temp_min),
    tempMax:     Math.round(data.main.temp_max),
    humidity:    data.main.humidity,
    pressure:    data.main.pressure,
    visibility:  data.visibility,
    uvi:         null,
    windSpeed:   Math.round(data.wind.speed * 3.6), // m/s → km/h
    description: data.weather[0].description,
    icon:        data.weather[0].icon,
    weatherId,
    weatherTag:  tag,
    suggestions: getSuggestions(tag),
    updatedAt:   new Date().toISOString(),
  };
};

// ─────────────────────────────────────────────────────────────
// Lấy thời tiết theo tọa độ GPS
// ─────────────────────────────────────────────────────────────
const getCurrentWeatherByCoords = async (lat, lon) => {
  const { data } = await axios.get(`${BASE_URL}/weather`, {
    params: { lat, lon, appid: API_KEY, units: "metric", lang: "vi" },
  });

  const weatherId = data.weather[0].id;
  const temp      = Math.round(data.main.temp);
  const tag       = getWeatherTag(weatherId, temp);

  let displayName = data.name;
  let displayCountry = data.sys.country;

  const latNum = parseFloat(lat);
  const lonNum = parseFloat(lon);

  // Hoàng Sa range: lat ~ [15.5, 17.5], lon ~ [111.0, 113.5]
  if (latNum >= 15.5 && latNum <= 17.5 && lonNum >= 111.0 && lonNum <= 113.5) {
    displayName = "Quần đảo Hoàng Sa";
    displayCountry = "VN";
  }
  // Trường Sa range: lat ~ [7.0, 12.0], lon ~ [111.0, 118.0]
  else if (latNum >= 7.0 && latNum <= 12.0 && lonNum >= 111.0 && lonNum <= 118.0) {
    displayName = "Quần đảo Trường Sa";
    displayCountry = "VN";
  }

  return {
    city:        displayName,
    country:     displayCountry,
    temp,
    feelsLike:   Math.round(data.main.feels_like),
    humidity:    data.main.humidity,
    pressure:    data.main.pressure,
    visibility:  data.visibility,
    uvi:         null,
    windSpeed:   Math.round(data.wind.speed * 3.6),
    description: data.weather[0].description,
    icon:        data.weather[0].icon,
    weatherId,
    weatherTag:  tag,
    suggestions: getSuggestions(tag),
    updatedAt:   new Date().toISOString(),
  };
};

// ─────────────────────────────────────────────────────────────
// Dự báo 5 ngày / 3 giờ
// ─────────────────────────────────────────────────────────────
const getForecast = async (city) => {
  const cleanCity = city.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g, 'd');
  
  let params = { appid: API_KEY, units: "metric", lang: "vi" };
  let isHoangSa = false;
  let isTruongSa = false;

  if (cleanCity.includes("hoang sa") || cleanCity.includes("pattle island") || cleanCity.includes("sansha")) {
    params.lat = 16.5000;
    params.lon = 112.0000;
    isHoangSa = true;
  } else if (cleanCity.includes("truong sa") || cleanCity.includes("spratly")) {
    params.lat = 8.6300;
    params.lon = 111.9100;
    isTruongSa = true;
  } else {
    params.q = city;
  }

  const { data } = await axios.get(`${BASE_URL}/forecast`, { params });

  // Group theo ngày — lấy đại diện 1 record/ngày (12:00)
  const dailyMap = {};
  data.list.forEach((item) => {
    const date = item.dt_txt.split(" ")[0];
    if (!dailyMap[date] || item.dt_txt.includes("12:00")) {
      dailyMap[date] = {
        date,
        temp:        Math.round(item.main.temp),
        tempMin:     Math.round(item.main.temp_min),
        tempMax:     Math.round(item.main.temp_max),
        humidity:    item.main.humidity,
        description: item.weather[0].description,
        icon:        item.weather[0].icon,
        weatherId:   item.weather[0].id,
        weatherTag:  getWeatherTag(item.weather[0].id, item.main.temp),
      };
    }
  });

  // Trích xuất 8 bản ghi đầu tiên đại diện cho 24 giờ tiếp theo (3 giờ/bản ghi)
  const hourly = data.list.slice(0, 8).map((item) => {
    return {
      time:        item.dt_txt.split(" ")[1].substring(0, 5),
      temp:        Math.round(item.main.temp),
      humidity:    item.main.humidity,
      windSpeed:   Math.round(item.wind.speed * 3.6), // m/s → km/h
      rainChance:  Math.round((item.pop || 0) * 100),
      description: item.weather[0].description,
      icon:        item.weather[0].icon,
      weatherId:   item.weather[0].id
    };
  });

  let displayName = data.city.name;
  let displayCountry = data.city.country;

  if (isHoangSa) {
    displayName = "Quần đảo Hoàng Sa";
    displayCountry = "VN";
  } else if (isTruongSa) {
    displayName = "Quần đảo Trường Sa";
    displayCountry = "VN";
  }

  return {
    city:    displayName,
    country: displayCountry,
    forecast: Object.values(dailyMap).slice(0, 7), // Tối đa 7 ngày
    hourly:  hourly, // 24 giờ tiếp theo
    list:    data.list.slice(0, 12) // 12 điểm dự báo gốc từ OpenWeather API
  };
};

// ─────────────────────────────────────────────────────────────
// Autocomplete tên thành phố (dùng Geocoding API)
// ─────────────────────────────────────────────────────────────
const searchCities = async (query) => {
  const cleanQuery = query.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g, 'd');
  
  let customResults = [];
  if (cleanQuery.includes("hoang sa") || cleanQuery.includes("pattle island") || cleanQuery.includes("sansha")) {
    customResults.push({
      name:    "Quần đảo Hoàng Sa",
      country: "VN",
      state:   "Đà Nẵng",
      lat:     16.5000,
      lon:     112.0000,
      display: "Quần đảo Hoàng Sa, Đà Nẵng, VN 🇻🇳",
    });
  }
  if (cleanQuery.includes("truong sa") || cleanQuery.includes("spratly")) {
    customResults.push({
      name:    "Quần đảo Trường Sa",
      country: "VN",
      state:   "Khánh Hòa",
      lat:     8.6300,
      lon:     111.9100,
      display: "Quần đảo Trường Sa, Khánh Hòa, VN 🇻🇳",
    });
  }

  const { data } = await axios.get(
    "https://api.openweathermap.org/geo/1.0/direct",
    {
      params: {
        q:     query,
        limit: 5,
        appid: API_KEY,
      },
    }
  );

  let apiResults = data.map((c) => ({
    name:    c.name,
    country: c.country,
    state:   c.state || "",
    lat:     c.lat,
    lon:     c.lon,
    display: c.state ? `${c.name}, ${c.state}, ${c.country}` : `${c.name}, ${c.country}`,
  }));

  // Filter out any disputed results for Hoang Sa / Truong Sa coordinates or names
  apiResults = apiResults.filter(c => {
    const latNum = parseFloat(c.lat);
    const lonNum = parseFloat(c.lon);
    
    const isHoangSaCoords = latNum >= 15.5 && latNum <= 17.5 && lonNum >= 111.0 && lonNum <= 113.5;
    const isTruongSaCoords = latNum >= 7.0 && latNum <= 12.0 && lonNum >= 111.0 && lonNum <= 118.0;
    
    const isDisputedName = c.name.toLowerCase().includes("sansha") || 
                           c.name.toLowerCase().includes("pattle island") ||
                           (c.state && c.state.toLowerCase().includes("sansha"));

    return !isHoangSaCoords && !isTruongSaCoords && !isDisputedName;
  });

  return customResults.concat(apiResults);
};

module.exports = {
  getCurrentWeatherByCity,
  getCurrentWeatherByCoords,
  getForecast,
  searchCities,
  getWeatherTag,
};
