/**
 * api/order.js (Vanilla JS, global WS namespace)
 */
(function() {
  function createOrder(orderData) {
    return WS.fetchJSON(WS.API_BASE + "/orders", {
      method: "POST",
      body: JSON.stringify(orderData),
    });
  }

  function getMyOrders(params) {
    params = params || {};
    const query = new URLSearchParams(params).toString();
    return WS.fetchJSON(WS.API_BASE + "/orders/my" + (query ? "?" + query : ""));
  }

  function getOrderById(id) {
    return WS.fetchJSON(WS.API_BASE + "/orders/" + id);
  }

  function cancelOrder(id) {
    return WS.fetchJSON(WS.API_BASE + "/orders/" + id + "/cancel", { method: "PATCH" });
  }

  // Admin only
  function getAllOrders(params) {
    params = params || {};
    const query = new URLSearchParams(params).toString();
    return WS.fetchJSON(WS.API_BASE + "/orders" + (query ? "?" + query : ""));
  }
  function updateOrderStatus(id, status, note, isPaid) {
    const payload = { status: status, note: note || "" };
    if (isPaid !== undefined) payload.isPaid = isPaid;
    return WS.fetchJSON(WS.API_BASE + "/orders/" + id + "/status", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }


  window.WS = window.WS || {};
  Object.assign(window.WS, { createOrder, getMyOrders, getOrderById, cancelOrder, getAllOrders, updateOrderStatus });
})();
