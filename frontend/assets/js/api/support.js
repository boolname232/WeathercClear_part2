(function (global) {
  'use strict';

  function createSupportTicket(data) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/support', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  function getUserActiveTicket() {
    return global.WS.fetchJSON(global.WS.API_BASE + '/support/active');
  }

  function getSupportTicketById(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/support/' + id);
  }

  function sendAdminReply(id, message) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/support/' + id + '/reply', {
      method: 'POST',
      body: JSON.stringify({ message: message }),
    });
  }

  function getSupportTickets(params) {
    params = params || {};
    var filtered = {};
    Object.keys(params).forEach(function (k) {
      if (params[k] !== '' && params[k] != null) filtered[k] = params[k];
    });
    var query = new URLSearchParams(filtered).toString();
    return global.WS.fetchJSON(global.WS.API_BASE + '/support' + (query ? '?' + query : ''));
  }

  function updateSupportTicketStatus(id, status) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/support/' + id, {
      method: 'PUT',
      body: JSON.stringify({ status: status }),
    });
  }

  function deleteSupportTicket(id) {
    return global.WS.fetchJSON(global.WS.API_BASE + '/support/' + id, {
      method: 'DELETE',
    });
  }

  global.WS = global.WS || {};
  Object.assign(global.WS, {
    createSupportTicket: createSupportTicket,
    getUserActiveTicket: getUserActiveTicket,
    getSupportTicketById: getSupportTicketById,
    sendAdminReply: sendAdminReply,
    getSupportTickets: getSupportTickets,
    updateSupportTicketStatus: updateSupportTicketStatus,
    deleteSupportTicket: deleteSupportTicket,
  });

}(window));
