(function (global) {
  'use strict';
  function register(d) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/auth/register', {
      method:'POST', body:JSON.stringify({name:d.name,email:d.email,password:d.password})
    });
  }
  function login(d) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/auth/login', {
      method:'POST', body:JSON.stringify({email:d.email,password:d.password})
    }).then(function(res) {
      if (res && res.success && res.token) global.WS.setAuth(res.token, res.user);
      return res;
    });
  }
  function getMe() { return global.WS.fetchJSON(global.WS.API_BASE+'/auth/me'); }
  function changePassword(d) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/auth/change-password', {
      method:'PUT', body:JSON.stringify({currentPassword:d.currentPassword,newPassword:d.newPassword})
    });
  }
  function logout() { global.WS.clearAuth(); global.location.href = global.WS.toAppPath ? global.WS.toAppPath('/index.html') : '/index.html'; }

  global.WS.register=register; global.WS.login=login; global.WS.getMe=getMe;
  global.WS.changePassword=changePassword; global.WS.logout=logout;
}(window));
