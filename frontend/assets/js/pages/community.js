(function (global) {
  'use strict';

  var currentUser = null;
  var postsData = [];
  var currentPage = 1;
  var limitPerPage = 2; // Split 4 posts into 2 pages to make Load More visible immediately
  var totalPosts = 0;
  var selectedDate = '';

  function init() {
    currentUser = global.WS.getUser();
    renderPostFormBox();
    bindDateFilterBox();

    // Bind click event for Load More button
    var btnLoadMore = document.getElementById('btnLoadMore');
    if (btnLoadMore) {
      btnLoadMore.addEventListener('click', function () {
        btnLoadMore.disabled = true;
        btnLoadMore.innerHTML = '<span>⏳ Đang tải bài viết...</span>';
        currentPage++;
        loadTimeline(false);
      });
    }

    currentPage = 1;
    loadTimeline(true);
  }

  var selectedColor = 'default';

  // ── Render Write Post Box ────────────────────────────────────
  function renderPostFormBox() {
    var container = document.getElementById('createPostContainer');
    if (!container) return;

    if (global.WS.isLoggedIn() && currentUser) {
      selectedColor = 'default';
      var init = currentUser.name.charAt(0).toUpperCase();
      container.innerHTML =
        '<div class="write-post-card color-default" id="writePostCard">' +
          '<div class="write-post-header">' +
            '<div class="user-avatar">' + esc(init) + '</div>' +
            '<span class="write-post-title">Thảo luận điều gì đó...</span>' +
          '</div>' +
          '<div class="write-post-body">' +
            '<textarea id="postContentInput" placeholder="Hôm nay thời tiết thế nào? Bạn muốn tán gẫu điều gì?..." maxlength="500"></textarea>' +
            '<div class="post-image-preview-wrapper" id="postImagePreviewWrapper" style="display: none; position: relative; margin-top: 12px; max-width: 150px; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.05);">' +
              '<img id="postImagePreview" src="" style="width: 100%; height: auto; display: block;">' +
              '<button type="button" id="btnRemoveImage" style="position: absolute; top: 4px; right: 4px; background: rgba(15,23,42,0.6); color: #fff; border: none; border-radius: 50%; width: 20px; height: 20px; font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-weight: bold;">✕</button>' +
            '</div>' +
          '</div>' +
          '<div class="write-post-footer" style="flex-wrap: wrap; gap: 12px; align-items: center;">' +
            '<div class="post-color-selector">' +
              '<span class="color-label">Màu nền:</span>' +
              '<div class="color-options">' +
                '<span class="color-dot active" data-color="default" style="background:#ffffff; border:1px solid #cbd5e1;" title="Mặc định"></span>' +
                '<span class="color-dot" data-color="indigo" style="background:#4f46e5;" title="Xanh Indigo"></span>' +
                '<span class="color-dot" data-color="emerald" style="background:#10b981;" title="Lục Bảo"></span>' +
                '<span class="color-dot" data-color="sunset" style="background:#f97316;" title="Hoàng Hôn"></span>' +
                '<span class="color-dot" data-color="cyan" style="background:#06b6d4;" title="Xanh Cyan"></span>' +
                '<span class="color-dot" data-color="pink" style="background:#ec4899;" title="Hồng Thạch"></span>' +
              '</div>' +
            '</div>' +
            '<div class="post-image-select">' +
              '<input type="file" id="postImageFile" accept="image/*" style="display: none;">' +
              '<button type="button" class="btn-select-image" id="btnSelectImage" title="Thêm ảnh">🖼️ Đính kèm ảnh</button>' +
            '</div>' +
            '<div style="display: flex; align-items: center; gap: 12px; margin-left: auto;">' +
              '<span class="post-char-count" id="postCharCount">0/500</span>' +
              '<button class="btn-submit-post" id="btnSubmitPost" disabled>Đăng bài</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      var card = document.getElementById('writePostCard');
      var textarea = document.getElementById('postContentInput');
      var charCount = document.getElementById('postCharCount');
      var btnSubmit = document.getElementById('btnSubmitPost');
      var colorDots = container.querySelectorAll('.color-dot');
      var fileInput = document.getElementById('postImageFile');
      var btnSelectImage = document.getElementById('btnSelectImage');
      var btnRemoveImage = document.getElementById('btnRemoveImage');
      var previewWrapper = document.getElementById('postImagePreviewWrapper');
      var previewImg = document.getElementById('postImagePreview');

      function updateSubmitState() {
        var textLen = textarea.value.trim().length;
        var hasFile = fileInput.files && fileInput.files[0];
        btnSubmit.disabled = (textLen === 0 && !hasFile);
      }

      // Bind color selector click events
      colorDots.forEach(function (dot) {
        dot.addEventListener('click', function () {
          colorDots.forEach(function (d) { d.classList.remove('active'); });
          dot.classList.add('active');
          
          var color = dot.getAttribute('data-color');
          selectedColor = color;
          
          // Reset card classes and apply selected color
          card.className = 'write-post-card color-' + color;
        });
      });

      // Bind image select events
      btnSelectImage.addEventListener('click', function () {
        fileInput.click();
      });

      fileInput.addEventListener('change', function () {
        var file = fileInput.files[0];
        if (file) {
          var reader = new FileReader();
          reader.onload = function (e) {
            previewImg.src = e.target.result;
            previewWrapper.style.display = 'block';
            updateSubmitState();
          };
          reader.readAsDataURL(file);
        } else {
          previewImg.src = '';
          previewWrapper.style.display = 'none';
          updateSubmitState();
        }
      });

      btnRemoveImage.addEventListener('click', function () {
        fileInput.value = '';
        previewImg.src = '';
        previewWrapper.style.display = 'none';
        updateSubmitState();
      });

      textarea.addEventListener('input', function () {
        var len = textarea.value.trim().length;
        charCount.textContent = len + '/500';
        updateSubmitState();
      });

      btnSubmit.addEventListener('click', function () {
        var content = textarea.value.trim();
        var hasFile = fileInput.files && fileInput.files[0];
        if (!content && !hasFile) return;

        btnSubmit.disabled = true;

        var payload;
        if (hasFile) {
          payload = new FormData();
          payload.append('type', 'chat');
          payload.append('content', content);
          payload.append('color', selectedColor);
          payload.append('image', fileInput.files[0]);
        } else {
          payload = {
            type: 'chat',
            content: content,
            color: selectedColor
          };
        }

        global.WS.createPost(payload)
          .then(function (res) {
            if (res && res.success) {
              global.WS.toast(res.message || 'Đăng bài thành công!');
              textarea.value = '';
              charCount.textContent = '0/500';
              btnSubmit.disabled = true;
              
              // Reset file input & preview
              fileInput.value = '';
              previewImg.src = '';
              previewWrapper.style.display = 'none';
              
              // Reset selector to default
              colorDots.forEach(function (d) { d.classList.remove('active'); });
              container.querySelector('[data-color="default"]').classList.add('active');
              selectedColor = 'default';
              card.className = 'write-post-card color-default';

              // Nếu là admin đăng thì hiển thị ngay lập tức
              if (currentUser.role === 'admin') {
                loadTimeline();
              }
            } else {
              global.WS.toast(res.message || 'Có lỗi xảy ra', 'error');
              btnSubmit.disabled = false;
            }
          })
          .catch(function (err) {
            global.WS.toast(err.message || 'Lỗi kết nối máy chủ', 'error');
            btnSubmit.disabled = false;
          });
      });

    } else {
      container.innerHTML =
        '<div class="login-prompt-card">' +
          '<p>Bạn cần đăng nhập để tham gia thảo luận và viết bài đăng.</p>' +
          '<a href="' + global.WS.toAppPath('/pages/login.html') + '" class="btn-prompt-login">🔑 Đăng nhập ngay</a>' +
        '</div>';
    }
  }

  // ── Load Timeline Posts ──────────────────────────────────────
  function loadTimeline(reset) {
    if (reset === undefined) reset = true;
    var container = document.getElementById('postsContainer');
    if (!container) return;

    if (reset) {
      currentPage = 1;
      container.innerHTML = '<div class="timeline-loading"><p>Đang tải dòng thời gian...</p></div>';
    }

    var params = { type: 'chat', page: currentPage, limit: limitPerPage };
    if (selectedDate) {
      params.date = selectedDate;
    }

    global.WS.getPosts(params)
      .then(function (res) {
        if (res && res.success) {
          var newPosts = res.posts || [];
          totalPosts = res.total || 0;
          
          if (reset) {
            postsData = newPosts;
          } else {
            postsData = postsData.concat(newPosts);
          }
          
          renderTimeline(postsData, container);
          renderLoadMoreButton();
        } else {
          if (reset) {
            container.innerHTML = '<div class="timeline-empty"><p>Không thể tải bài đăng.</p></div>';
          } else {
            global.WS.toast('Không thể tải thêm bài đăng.', 'error');
            var btn = document.getElementById('btnLoadMore');
            if (btn) {
              btn.disabled = false;
              btn.innerHTML = '<span>➕ Tải thêm bài đăng</span>';
            }
          }
        }
      })
      .catch(function (err) {
        if (reset) {
          container.innerHTML = '<div class="timeline-empty"><p>Lỗi kết nối: ' + esc(err.message) + '</p></div>';
        } else {
          global.WS.toast('Lỗi kết nối: ' + err.message, 'error');
          var btn = document.getElementById('btnLoadMore');
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span>➕ Tải thêm bài đăng</span>';
          }
        }
      });
  }

  function renderLoadMoreButton() {
    var btn = document.getElementById('btnLoadMore');
    if (!btn) return;

    if (currentPage * limitPerPage >= totalPosts) {
      btn.style.display = 'none';
      return;
    }

    btn.style.display = 'inline-flex';
    btn.disabled = false;
    btn.innerHTML = '<span>➕ Tải thêm bài đăng</span>';
  }

  function bindDateFilterBox() {
    var dateFilter = document.getElementById('timelineDateFilter');
    var btnToday = document.getElementById('btnFilterToday');
    var btnAll = document.getElementById('btnFilterAll');

    if (dateFilter) {
      dateFilter.addEventListener('change', function () {
        selectedDate = dateFilter.value;
        if (selectedDate) {
          if (btnAll) btnAll.style.display = 'inline-block';
        } else {
          if (btnAll) btnAll.style.display = 'none';
        }
        currentPage = 1;
        loadTimeline(true);
      });
    }

    if (btnToday) {
      btnToday.addEventListener('click', function () {
        var todayStr = getTodayString();
        if (dateFilter) {
          dateFilter.value = todayStr;
          // Trigger change event manually
          var event = new Event('change');
          dateFilter.dispatchEvent(event);
        }
      });
    }

    if (btnAll) {
      btnAll.addEventListener('click', function () {
        if (dateFilter) {
          dateFilter.value = '';
          var event = new Event('change');
          dateFilter.dispatchEvent(event);
        }
      });
    }
  }

  function getTodayString() {
    var d = new Date();
    var month = '' + (d.getMonth() + 1);
    var day = '' + d.getDate();
    var year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [year, month, day].join('-');
  }

  // ── Render Timeline ──────────────────────────────────────────
  function renderTimeline(posts, container) {
    if (!posts || posts.length === 0) {
      container.innerHTML =
        '<div class="timeline-empty">' +
          '💬 Chưa có cuộc thảo luận nào. Hãy là người đầu tiên chia sẻ!' +
        '</div>';
      return;
    }

    container.innerHTML = posts.map(function (post) {
      var init = post.authorName.charAt(0).toUpperCase();
      var isAdmin = post.author && post.author.role === 'admin';
      
      // Kiểm tra xem user hiện tại đã thích bài viết chưa
      var hasLiked = currentUser && post.likes.indexOf(currentUser._id) !== -1;
      
      // Render danh sách bình luận
      var commentsHtml = renderCommentsList(post.comments);

      // Comment form
      var commentFormHtml = '';
      if (global.WS.isLoggedIn()) {
        commentFormHtml =
          '<div class="comment-form">' +
            '<input type="text" class="comment-input" placeholder="Viết bình luận..." id="commentInput-' + post._id + '">' +
            '<button class="btn-comment-submit" data-post-id="' + post._id + '">Gửi</button>' +
          '</div>';
      } else {
        commentFormHtml =
          '<div class="no-comments" style="text-align: left; padding: 4px 8px;">' +
            '<a href="' + global.WS.toAppPath('/pages/login.html') + '" style="color: var(--primary); font-weight: 600;">Đăng nhập</a> để bình luận' +
          '</div>';
      }

      var imageHtml = '';
      if (post.image) {
        var imgUrl = post.image;
        if (imgUrl.indexOf('http') !== 0) {
          imgUrl = 'https://weather-clear-backend.onrender.com' + imgUrl;
        }
        imageHtml = '<div class="post-image-wrapper">' +
          '<img src="' + esc(imgUrl) + '" alt="Post image" class="post-card-image" onclick="window.open(\'' + esc(imgUrl) + '\', \'_blank\')">' +
        '</div>';
      }

      return '<article class="post-card color-' + (post.color || 'default') + '" id="post-' + post._id + '">' +
        '<div class="post-card-header">' +
          '<div class="post-author-info">' +
            '<div class="user-avatar user-avatar-sm">' + esc(init) + '</div>' +
            '<div class="post-meta">' +
              '<span class="post-author-name">' +
                esc(post.authorName) +
                (isAdmin ? '<span class="badge-admin">Admin</span>' : '') +
              '</span>' +
              '<span class="post-time">' + timeAgo(post.createdAt) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="post-card-body">' +
          '<p style="margin: 0; white-space: pre-wrap; word-break: break-word;">' + esc(post.content) + '</p>' +
          imageHtml +
        '</div>' +
        '<div class="post-card-actions">' +
          '<button class="action-btn ' + (hasLiked ? 'liked' : '') + '" data-like-id="' + post._id + '">' +
            '❤️ <span class="likes-count">' + post.likes.length + '</span> Thích' +
          '</button>' +
          '<button class="action-btn" data-toggle-comments="' + post._id + '">' +
            '💬 <span class="comments-count">' + post.comments.length + '</span> Bình luận' +
          '</button>' +
        '</div>' +
        '<div class="comments-wrapper" id="commentsWrapper-' + post._id + '">' +
          '<div class="comment-list" id="commentList-' + post._id + '">' + commentsHtml + '</div>' +
          commentFormHtml +
        '</div>' +
      '</article>';
    }).join('');

    // Gắn sự kiện Thích & Bình luận
    attachTimelineEvents(container);
  }

  function renderCommentsList(comments) {
    if (!comments || comments.length === 0) {
      return '<div class="no-comments">Chưa có bình luận nào. Hãy thảo luận ngay!</div>';
    }

    return comments.map(function (c) {
      var init = c.authorName.charAt(0).toUpperCase();
      return '<div class="comment-item">' +
        '<div class="user-avatar user-avatar-sm" style="width:28px; height:28px; font-size:11px;">' + esc(init) + '</div>' +
        '<div class="comment-content-box">' +
          '<div class="comment-author-row">' +
            '<span class="comment-author-name">' + esc(c.authorName) + '</span>' +
            '<span class="comment-time">' + timeAgo(c.createdAt || c.timestamp) + '</span>' +
          '</div>' +
          '<p class="comment-text">' + esc(c.content) + '</p>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  // ── Attach Events ────────────────────────────────────────────
  function attachTimelineEvents(container) {
    // Thả tim
    container.querySelectorAll('[data-like-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!global.WS.isLoggedIn()) {
          global.WS.toast('Vui lòng đăng nhập để thả tim bài viết!', 'warning');
          return;
        }
        var postId = btn.getAttribute('data-like-id');
        btn.disabled = true;

        global.WS.likePost(postId)
          .then(function (res) {
            btn.disabled = false;
            if (res && res.success) {
              btn.classList.toggle('liked', res.liked);
              btn.querySelector('.likes-count').textContent = res.likesCount;
            }
          })
          .catch(function () {
            btn.disabled = false;
          });
      });
    });

    // Thêm bình luận
    container.querySelectorAll('.btn-comment-submit').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var postId = btn.getAttribute('data-post-id');
        var input = document.getElementById('commentInput-' + postId);
        var content = input.value.trim();

        if (!content) return;
        btn.disabled = true;

        global.WS.commentPost(postId, content)
          .then(function (res) {
            btn.disabled = false;
            if (res && res.success) {
              input.value = '';
              // Cập nhật danh sách bình luận
              var listContainer = document.getElementById('commentList-' + postId);
              if (listContainer) {
                listContainer.innerHTML = renderCommentsList(res.comments);
                // Cuộn xuống cuối
                listContainer.scrollTop = listContainer.scrollHeight;
              }
              // Cập nhật số lượng bình luận
              var postCard = document.getElementById('post-' + postId);
              if (postCard) {
                var commentCountEl = postCard.querySelector('[data-toggle-comments] .comments-count');
                if (commentCountEl) commentCountEl.textContent = res.comments.length;
              }
            } else {
              global.WS.toast(res.message || 'Có lỗi xảy ra', 'error');
            }
          })
          .catch(function (err) {
            btn.disabled = false;
            global.WS.toast(err.message || 'Lỗi kết nối', 'error');
          });
      });
    });

    // Thêm Enter key submit bình luận
    container.querySelectorAll('.comment-input').forEach(function (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var postId = input.id.split('-')[1];
          var btn = input.parentNode.querySelector('.btn-comment-submit');
          if (btn) btn.click();
        }
      });
    });
  }

  // ── Utils ────────────────────────────────────────────────────
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
