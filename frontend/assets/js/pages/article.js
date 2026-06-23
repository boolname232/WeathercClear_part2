(function (global) {
  'use strict';

  var postId = null;
  var currentUser = null;

  function init() {
    currentUser = global.WS.getUser();
    
    // Parse post ID from URL parameters
    var params = new URLSearchParams(global.location.search);
    postId = params.get('id');

    if (!postId) {
      renderError("Không tìm thấy mã bài viết.");
      return;
    }

    loadArticle();
  }

  function renderError(msg) {
    var contentEl = document.getElementById('articleContent');
    if (contentEl) {
      contentEl.innerHTML =
        '<div class="article-error">' +
          '<h2>⚠️ Lỗi</h2>' +
          '<p>' + esc(msg) + '</p>' +
          '<a href="/index.html" class="btn-back" style="margin-top:16px; margin-bottom:0;">Về trang chủ</a>' +
        '</div>';
    }
  }

  // ── Load Article Details ──────────────────────────────────────
  function loadArticle() {
    global.WS.getPostById(postId)
      .then(function (res) {
        if (res && res.success && res.post) {
          renderArticle(res.post);
          renderCommentsSection(res.post);
        } else {
          renderError(res.message || "Không thể tải nội dung bài viết.");
        }
      })
      .catch(function (err) {
        renderError(err.message || "Lỗi kết nối máy chủ khi tải bài viết.");
      });
  }

  // ── Render Article Content ────────────────────────────────────
  function renderArticle(post) {
    var contentEl = document.getElementById('articleContent');
    if (!contentEl) return;

    var init = post.authorName.charAt(0).toUpperCase();
    var authorBadge = '<div class="author-badge">' + esc(init) + '</div>';
    
    var summaryHtml = post.summary 
      ? '<div class="article-summary-box">' + esc(post.summary) + '</div>' 
      : '';

    var imageHtml = '';
    if (post.image) {
      var imgUrl = post.image;
      if (imgUrl.indexOf('http') !== 0) {
        imgUrl = 'https://weather-clear-backend.onrender.com' + imgUrl;
      }
      imageHtml = '<div class="article-image-wrapper">' +
        '<img src="' + esc(imgUrl) + '" alt="Article image" class="article-image">' +
      '</div>';
    }

    contentEl.innerHTML =
      '<article class="article-card">' +
        '<div class="article-header">' +
          '<h1 class="article-title">' + esc(post.title) + '</h1>' +
          '<div class="article-meta">' +
            '<div class="article-author">' +
              authorBadge +
              '<span>Tác giả: <strong>' + esc(post.authorName) + '</strong> (Quản trị viên)</span>' +
            '</div>' +
            '<span class="article-date">📅 ' + formatFullDate(post.createdAt) + '</span>' +
          '</div>' +
        '</div>' +
        summaryHtml +
        imageHtml +
        '<div class="article-body">' + esc(post.content) + '</div>' +
      '</article>';
  }

  // ── Render Comments Section ──────────────────────────────────
  function renderCommentsSection(post) {
    var section = document.getElementById('commentsSection');
    var countBadge = document.getElementById('commentsCount');
    var listContainer = document.getElementById('commentList');
    var formWrapper = document.getElementById('commentFormWrapper');

    if (!section || !countBadge || !listContainer || !formWrapper) return;

    // Show the comments section wrapper
    section.style.display = 'block';
    
    // Set counts
    countBadge.textContent = post.comments ? post.comments.length : 0;

    // Render list
    listContainer.innerHTML = renderCommentsList(post.comments);

    // Render input form
    if (global.WS.isLoggedIn()) {
      formWrapper.innerHTML =
        '<div class="comment-form">' +
          '<div class="comment-form-title">Đăng bình luận thảo luận của bạn:</div>' +
          '<div class="comment-textarea-wrapper">' +
            '<textarea class="comment-textarea" id="articleCommentInput" placeholder="Nhập bình luận của bạn về bài báo này..." maxlength="500"></textarea>' +
            '<button class="btn-comment-submit" id="btnSubmitArticleComment">Gửi</button>' +
          '</div>' +
        '</div>';

      var btnSubmit = document.getElementById('btnSubmitArticleComment');
      var textarea = document.getElementById('articleCommentInput');

      btnSubmit.addEventListener('click', function () {
        var content = textarea.value.trim();
        if (!content) return;

        btnSubmit.disabled = true;

        global.WS.commentPost(postId, content)
          .then(function (res) {
            btnSubmit.disabled = false;
            if (res && res.success) {
              textarea.value = '';
              // Re-render list
              listContainer.innerHTML = renderCommentsList(res.comments);
              countBadge.textContent = res.comments.length;
              // Scroll to bottom of comments list
              listContainer.scrollTop = listContainer.scrollHeight;
            } else {
              global.WS.toast(res.message || 'Có lỗi xảy ra', 'error');
            }
          })
          .catch(function (err) {
            btnSubmit.disabled = false;
            global.WS.toast(err.message || 'Lỗi kết nối', 'error');
          });
      });
    } else {
      formWrapper.innerHTML =
        '<div class="login-prompt-comment">' +
          'Bạn cần <a href="' + global.WS.toAppPath('/pages/login.html') + '">đăng nhập</a> để gửi bình luận thảo luận.' +
        '</div>';
    }
  }

  function renderCommentsList(comments) {
    if (!comments || comments.length === 0) {
      return '<div class="no-comments">Chưa có bình luận nào. Hãy chia sẻ ý kiến của bạn!</div>';
    }

    return comments.map(function (c) {
      var init = c.authorName.charAt(0).toUpperCase();
      return '<div class="comment-item">' +
        '<div class="comment-avatar">' + esc(init) + '</div>' +
        '<div class="comment-content-box">' +
          '<div class="comment-author-row">' +
            '<span class="comment-author-name">' + esc(c.authorName) + '</span>' +
            '<span class="comment-time">' + timeAgo(c.createdAt) + '</span>' +
          '</div>' +
          '<p class="comment-text">' + esc(c.content) + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  // ── Utils ────────────────────────────────────────────────────
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatFullDate(dateStr) {
    if (!dateStr) return '';
    var d = new Date(dateStr);
    return (global.WS.formatDateTime) ? global.WS.formatDateTime(dateStr) : d.toLocaleString('vi-VN');
  }

  function timeAgo(dateString) {
    if (!dateString) return 'Vừa xong';
    var now = new Date();
    var date = new Date(dateString);
    var seconds = Math.floor((now - date) / 1000);
    if (seconds < 10) return "vừa xong";
    if (seconds < 60) return seconds + " giây trước";
    var minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes + " phút trước";
    var hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + " giờ trước";
    var days = Math.floor(hours / 24);
    if (days < 30) return days + " ngày trước";
    return global.WS.formatDate ? global.WS.formatDate(dateString) : date.toLocaleDateString('vi-VN');
  }

  // Khởi động khi tải xong trang
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

}(window));
