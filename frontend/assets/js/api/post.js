(function (global) {
  'use strict';

  function getPosts(params) {
    params = params || {};
    var filtered = {};
    Object.keys(params).forEach(function (k) {
      if (params[k] !== '' && params[k] != null) filtered[k] = params[k];
    });
    var query = new URLSearchParams(filtered).toString();
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts' + (query ? '?' + query : ''));
  }

  function getPostById(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/' + id);
  }

  function createPost(data) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts', {
      method: 'POST',
      body: data instanceof FormData ? data : JSON.stringify(data),
    });
  }

  function deletePost(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/' + id, {
      method: 'DELETE',
    });
  }

  function commentPost(id, content) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/' + id + '/comment', {
      method: 'POST',
      body: JSON.stringify({ content: content }),
    });
  }

  function likePost(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/' + id + '/like', {
      method: 'PUT',
    });
  }

  // ── Admin operations ─────────────────────────────────────────
  function getAdminPosts(params) {
    params = params || {};
    var filtered = {};
    Object.keys(params).forEach(function (k) {
      if (params[k] !== '' && params[k] != null) filtered[k] = params[k];
    });
    var query = new URLSearchParams(filtered).toString();
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/admin/all' + (query ? '?' + query : ''));
  }

  function approvePost(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/' + id + '/approve', {
      method: 'PUT',
    });
  }

  function rejectPost(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/posts/' + id + '/reject', {
      method: 'PUT',
    });
  }

  global.WS = global.WS || {};
  Object.assign(global.WS, {
    getPosts: getPosts,
    getPostById: getPostById,
    createPost: createPost,
    deletePost: deletePost,
    commentPost: commentPost,
    likePost: likePost,
    getAdminPosts: getAdminPosts,
    approvePost: approvePost,
    rejectPost: rejectPost,
  });

}(window));
