/**
 * storage.js — Auth + City + Theme storage
 * IIFE, exposes window.WS.* 
 * MUST load before helpers.js
 */
(function (global) {
  'use strict';

  var KEYS = {
    TOKEN:     'ws_token',
    USER:      'ws_user',
    CART:      'ws_cart',
    THEME:     'ws_theme',
    LAST_CITY: 'ws_last_city',
  };

  function getToken() { return localStorage.getItem(KEYS.TOKEN); }

  function getUser() {
    try { return JSON.parse(localStorage.getItem(KEYS.USER) || 'null'); }
    catch (e) { return null; }
  }

  // setAuth saves creds AND fires wsLogin so navbar re-renders
  function setAuth(token, user) {
    localStorage.setItem(KEYS.TOKEN, token);
    localStorage.setItem(KEYS.USER, JSON.stringify(user));
    try {
      document.dispatchEvent(new CustomEvent('wsLogin', { detail: { user: user } }));
      global.dispatchEvent(new CustomEvent('wsLogin', { detail: { user: user } }));
    } catch (e) {}
  }

  function clearAuth() {
    localStorage.removeItem(KEYS.TOKEN);
    localStorage.removeItem(KEYS.USER);
  }

  function isLoggedIn() { return !!getToken(); }
  function isAdmin()    { var u = getUser(); return !!(u && u.role === 'admin'); }

  function getTheme()      { return localStorage.getItem(KEYS.THEME) || 'dark'; }
  function setTheme(t)     { localStorage.setItem(KEYS.THEME, t); }

  // getLastCity always returns a non-empty string (Fix 3 fallback)
  function getLastCity() {
    return localStorage.getItem(KEYS.LAST_CITY) || 'Ho Chi Minh City';
  }
  function setLastCity(city) {
    if (city && city.trim()) localStorage.setItem(KEYS.LAST_CITY, city.trim());
  }

  global.WS = global.WS || {};
  global.WS.getToken    = getToken;
  global.WS.getUser     = getUser;
  global.WS.setAuth     = setAuth;
  global.WS.clearAuth   = clearAuth;
  global.WS.isLoggedIn  = isLoggedIn;
  global.WS.isAdmin     = isAdmin;
  global.WS.getTheme    = getTheme;
  global.WS.setTheme    = setTheme;
  global.WS.getLastCity = getLastCity;
  global.WS.setLastCity = setLastCity;

}(window));
