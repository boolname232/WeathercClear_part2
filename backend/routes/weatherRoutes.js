const express = require("express");
const router  = express.Router();
const {
  getCurrentWeather,
  getForecast,
  getWeatherSuggestions,
  searchCities,
} = require("../controllers/weatherController");

router.get("/current",  getCurrentWeather);     // ?city=HCM hoặc ?lat=&lon=
router.get("/forecast", getForecast);           // ?city=HCM
router.get("/suggest",  getWeatherSuggestions); // ?city=HCM ⭐ core feature
router.get("/cities",   searchCities);          // ?q=Ha → autocomplete

module.exports = router;
