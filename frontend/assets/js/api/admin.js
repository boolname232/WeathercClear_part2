/**
 * api/admin.js — Admin Stats & Revenue APIs (Vanilla JS)
 * MISSING FILE — not in original frontend
 * Covers: GET /api/admin/stats, GET /api/admin/revenue
 */
(function() {
  // GET /api/admin/stats
  // Returns: totalOrders, todayOrders, totalUsers, todayUsers,
  //          totalProducts, outOfStock, totalRevenue
  function getAdminStats() {
    return WS.fetchJSON(WS.API_BASE + "/admin/stats");
  }

  // GET /api/admin/revenue?period=7d|30d|12m
  // Returns: { period, data: [{ _id, revenue, orders }] }
  function getAdminRevenue(period) {
    period = period || "7d";
    return WS.fetchJSON(WS.API_BASE + "/admin/revenue?period=" + period);
  }

  function getTopProducts() {
    return WS.fetchJSON(WS.API_BASE + "/admin/top-products");
  }

  window.WS = window.WS || {};
  Object.assign(window.WS, { getAdminStats, getAdminRevenue, getTopProducts });
})();
