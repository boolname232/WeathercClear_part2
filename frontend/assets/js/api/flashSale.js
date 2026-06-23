(function (global) {
  'use strict';

  function getActiveFlashSales() {
    return global.WS.fetchJSON(global.WS.API_BASE + '/flash-sale');
  }

  function upsertFlashSale(data) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/flash-sale', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  function deactivateFlashSale(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/flash-sale/' + id, {
      method: 'DELETE',
    });
  }

  global.WS = global.WS || {};
  global.WS.getActiveFlashSales = getActiveFlashSales;
  global.WS.upsertFlashSale = upsertFlashSale;
  global.WS.deactivateFlashSale = deactivateFlashSale;
}(window));
