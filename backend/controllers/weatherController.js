const asyncHandler = require("express-async-handler");
const weatherService = require("../services/weatherService");
const Product = require("../models/Product");

// ─────────────────────────────────────────────────────────────
// @desc    Thời tiết hiện tại theo tên thành phố hoặc tọa độ
// @route   GET /api/weather/current?city=HCM | ?lat=10.8&lon=106.6
// @access  Public
// ─────────────────────────────────────────────────────────────
const getCurrentWeather = asyncHandler(async (req, res) => {
  const { city, lat, lon } = req.query;

  let weatherData;

  if (lat && lon) {
    weatherData = await weatherService.getCurrentWeatherByCoords(lat, lon);
  } else if (city) {
    weatherData = await weatherService.getCurrentWeatherByCity(city);
  } else {
    // Default: Hồ Chí Minh
    weatherData = await weatherService.getCurrentWeatherByCity("Ho Chi Minh City");
  }

  res.json({ success: true, weather: weatherData });
});

// ─────────────────────────────────────────────────────────────
// @desc    Dự báo 7 ngày
// @route   GET /api/weather/forecast?city=HCM
// @access  Public
// ─────────────────────────────────────────────────────────────
const getForecast = asyncHandler(async (req, res) => {
  const city = req.query.city || "Ho Chi Minh City";
  const forecast = await weatherService.getForecast(city);

  res.json({ success: true, ...forecast });
});

// ─────────────────────────────────────────────────────────────
// @desc    Gợi ý sản phẩm theo thời tiết ⭐ Core feature
// @route   GET /api/weather/suggest?city=HCM | ?lat=&lon=
// @access  Public
// ─────────────────────────────────────────────────────────────
const getWeatherSuggestions = asyncHandler(async (req, res) => {
  const { city, lat, lon } = req.query;

  // Lấy thời tiết
  let weatherData;
  if (lat && lon) {
    weatherData = await weatherService.getCurrentWeatherByCoords(lat, lon);
  } else {
    weatherData = await weatherService.getCurrentWeatherByCity(
      city || "Ho Chi Minh City"
    );
  }

  const { weatherTag } = weatherData;

  // Lấy sản phẩm phù hợp
  const products = await Product.find({
    weatherTags: { $in: [weatherTag, "all"] },
    isActive: true,
    stock: { $gt: 0 },
  })
    .populate("category", "name icon")
    .sort({ sold: -1 })
    .limit(8);

  res.json({
    success: true,
    weather: weatherData,
    suggestedProducts: products,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Autocomplete tên thành phố
// @route   GET /api/weather/cities?q=Ha
// @access  Public
// ─────────────────────────────────────────────────────────────
const searchCities = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || q.trim().length < 2) {
    return res.json({ success: true, cities: [] });
  }

  const cities = await weatherService.searchCities(q.trim());
  res.json({ success: true, cities });
});

module.exports = {
  getCurrentWeather,
  getForecast,
  getWeatherSuggestions,
  searchCities,
};
