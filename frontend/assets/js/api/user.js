/**
 * api/user.js — User & Admin User APIs (Vanilla JS)
 * MISSING FILE — not in original frontend
 * Covers: GET/PUT /api/users/profile, wishlist toggle,
 *         Admin: GET /api/users, PATCH role, PATCH status
 */
(function() {
  // ── User ────────────────────────────────────────────────────
  function getProfile() {
    return WS.fetchJSON(WS.API_BASE + "/users/profile");
  }

  function updateProfile(data) {
    // data có thể chứa file avatar → dùng FormData
    if (data instanceof FormData) {
      return WS.fetchJSON(WS.API_BASE + "/users/profile", {
        method: "PUT",
        body: data, // fetchJSON sẽ tự không set Content-Type cho FormData
      });
    }
    return WS.fetchJSON(WS.API_BASE + "/users/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  function toggleWishlist(productId) {
    return WS.fetchJSON(WS.API_BASE + "/users/wishlist/" + productId, {
      method: "POST",
    });
  }

  function getWishlist() {
    return WS.fetchJSON(WS.API_BASE + "/users/profile").then(function(res) {
      return res && res.user ? { success: true, wishlist: res.user.wishlist } : res;
    });
  }

  // ── Admin ────────────────────────────────────────────────────
  function getAllUsers(params) {
    params = params || {};
    const query = new URLSearchParams(params).toString();
    return WS.fetchJSON(WS.API_BASE + "/users" + (query ? "?" + query : ""));
  }

  function updateUserRole(userId, role) {
    return WS.fetchJSON(WS.API_BASE + "/users/" + userId + "/role", {
      method: "PATCH",
      body: JSON.stringify({ role: role }),
    });
  }

  function updateUserStatus(userId) {
    return WS.fetchJSON(WS.API_BASE + "/users/" + userId + "/status", {
      method: "PATCH",
    });
  }

  function deleteUser(userId) {
    return WS.fetchJSON(WS.API_BASE + "/users/" + userId, {
      method: "DELETE",
    });
  }

  function buyMascotSkin(skinId) {
    return WS.fetchJSON(WS.API_BASE + "/users/mascot/buy", {
      method: "POST",
      body: JSON.stringify({ skinId: skinId }),
    });
  }

  function equipMascotSkin(skinId, action) {
    return WS.fetchJSON(WS.API_BASE + "/users/mascot/equip", {
      method: "POST",
      body: JSON.stringify({ skinId: skinId, action: action }),
    });
  }

  function createUser(userData) {
    return WS.fetchJSON(WS.API_BASE + "/users", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  window.WS = window.WS || {};
  Object.assign(window.WS, {
    getProfile, updateProfile, toggleWishlist, getWishlist,
    getAllUsers, updateUserRole, updateUserStatus, deleteUser,
    buyMascotSkin, equipMascotSkin, createUser,
  });
})();
