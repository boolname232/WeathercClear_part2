(function (global) {
  'use strict';
  function getProducts(p) {
    p=p||{};
    var f={};
    Object.keys(p).forEach(function(k){if(p[k]!==''&&p[k]!=null)f[k]=p[k];});
    var q=new URLSearchParams(f).toString();
    return global.WS.fetchJSON(global.WS.API_BASE+'/products'+(q?'?'+q:''));
  }
  function getProductById(id) { return global.WS.fetchJSON(global.WS.API_BASE+'/products/'+id); }
  function getProductsByWeather(tag) { return global.WS.fetchJSON(global.WS.API_BASE+'/products/weather/'+tag); }

  function createProduct(formData) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/products', {
      method: 'POST',
      body: formData // Form data (contains image files)
    });
  }
  function updateProduct(id, formData) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/products/' + id, {
      method: 'PUT',
      body: formData // Form data
    });
  }
  function deleteProduct(id) {
    return global.WS.fetchJSON(global.WS.API_BASE+'/products/' + id, {
      method: 'DELETE'
    });
  }

  global.WS.getProducts=getProducts; global.WS.getProductById=getProductById;
  global.WS.getProductsByWeather=getProductsByWeather;
  global.WS.createProduct=createProduct; global.WS.updateProduct=updateProduct;
  global.WS.deleteProduct=deleteProduct;
}(window));
