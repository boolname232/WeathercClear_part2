(function () {
  'use strict';
  // Chặn chuột phải
  document.addEventListener('contextmenu', function (event) {
    event.preventDefault();
  });

  // Chặn phím tắt F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U (Xem nguồn trang)
  document.addEventListener('keydown', function (event) {
    if (
      event.key === 'F12' ||
      (event.ctrlKey && event.shiftKey && (event.key === 'I' || event.key === 'J')) ||
      (event.ctrlKey && event.key === 'u')
    ) {
      event.preventDefault();
      if (window.WS && window.WS.toast) {
        window.WS.toast('Hành động bị hạn chế để bảo vệ mã nguồn!', 'warning');
      } else {
        alert('Hành động bị hạn chế để bảo vệ mã nguồn!');
      }
    }
  });
})();
