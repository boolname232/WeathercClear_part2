(function (global) {
  'use strict';
  function getCurrentWeather(p) {
    p=p||{};
    var url = p.lat&&p.lon
      ? global.WS.API_BASE+'/weather/current?lat='+p.lat+'&lon='+p.lon
      : global.WS.API_BASE+'/weather/current?city='+encodeURIComponent(p.city||'Ho Chi Minh City');
    return global.WS.fetchJSON(url);
  }
  function getForecast(city) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/weather/forecast?city='+encodeURIComponent(city||'Ho Chi Minh City'));
  }
  function getWeatherSuggestions(p) {
    p=p||{};
    var url = p.lat&&p.lon
      ? global.WS.API_BASE+'/weather/suggest?lat='+p.lat+'&lon='+p.lon
      : global.WS.API_BASE+'/weather/suggest?city='+encodeURIComponent(p.city||'Ho Chi Minh City');
    return global.WS.fetchJSON(url);
  }
  function searchCities(q) {
    if (!q||q.trim().length<2) return Promise.resolve({cities:[]});
    return global.WS.fetchJSON(global.WS.API_BASE+'/weather/cities?q='+encodeURIComponent(q.trim()));
  }
  global.WS.getCurrentWeather=getCurrentWeather; global.WS.getForecast=getForecast;
  global.WS.getWeatherSuggestions=getWeatherSuggestions; global.WS.searchCities=searchCities;
}(window));
