const asyncHandler = require("express-async-handler");
const Post = require("../models/Post");

// @desc    Lấy danh sách bài viết đã duyệt công khai | @route GET /api/posts | @access Public
const getPosts = asyncHandler(async (req, res) => {
  const { type = "chat", page = 1, limit = 10, date } = req.query;
  const filter = { status: "approved" };

  if (type) {
    filter.type = type;
  }

  if (date) {
    const [year, month, day] = date.split("-").map(Number);
    const startDate = new Date(year, month - 1, day, 0, 0, 0, 0);
    const endDate = new Date(year, month - 1, day, 23, 59, 59, 999);
    filter.createdAt = { $gte: startDate, $lte: endDate };
  }

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .populate("author", "name avatar role")
    .populate("comments.author", "name avatar role");

  res.json({
    success: true,
    total,
    page: Number(page),
    limit: Number(limit),
    posts,
  });
});

// @desc    Lấy chi tiết một bài viết | @route GET /api/posts/:id | @access Public
const getPostById = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate("author", "name avatar role")
    .populate("comments.author", "name avatar role");

  if (!post) {
    res.status(404);
    throw new Error("Không tìm thấy bài viết");
  }

  res.json({ success: true, post });
});

// @desc    [Admin] Lấy tất cả bài viết để kiểm duyệt | @route GET /api/posts/admin/all | @access Admin
const getAdminPosts = asyncHandler(async (req, res) => {
  const { type, status, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (type) filter.type = type;
  if (status) filter.status = status;

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .populate("author", "name avatar role");

  res.json({
    success: true,
    total,
    page: Number(page),
    limit: Number(limit),
    posts,
  });
});

// @desc    Tạo bài viết mới | @route POST /api/posts | @access Private
const createPost = asyncHandler(async (req, res) => {
  const { type = "chat", title, summary, content, color = "default" } = req.body;

  if (!content || !content.trim()) {
    res.status(400);
    throw new Error("Nội dung bài đăng không được để trống");
  }

  if (type === "news") {
    // Chỉ admin mới có quyền đăng tin tức (news)
    if (req.user.role !== "admin") {
      res.status(403);
      throw new Error("Chỉ quản trị viên mới có quyền đăng tin tức bài báo");
    }
    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Tiêu đề bài báo không được để trống");
    }
  }

  // Khởi tạo bài viết
  const postData = {
    type,
    content: content.trim(),
    author: req.user._id,
    authorName: req.user.name,
    color: color || "default",
  };

  if (req.file) {
    postData.image = `/uploads/${req.file.filename}`;
  }

  if (type === "news") {
    postData.title = title.trim();
    postData.summary = summary ? summary.trim() : "";
    postData.status = "approved"; // Tin tức của Admin tự động được duyệt
  } else {
    // Bài đăng của User (chat) mặc định ở trạng thái pending, nếu là Admin đăng chat thì tự động approved
    postData.status = req.user.role === "admin" ? "approved" : "pending";
  }

  const post = await Post.create(postData);

  // Cộng 20 XP nếu bài đăng được duyệt ngay (ví dụ Admin đăng tin tức)
  if (post.status === "approved") {
    const { awardCloudXP } = require("./userController");
    await awardCloudXP(req.user._id, 20);
  }

  res.status(201).json({
    success: true,
    message: post.status === "approved" ? "Đăng bài thành công!" : "Bài viết đã được gửi và đang chờ duyệt từ quản trị viên.",
    post,
  });
});

// @desc    [Admin] Duyệt bài viết | @route PUT /api/posts/:id/approve | @access Admin
const approvePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error("Không tìm thấy bài viết");
  }

  post.status = "approved";
  await post.save();

  // Cộng 20 XP cho tác giả khi bài viết được duyệt
  const { awardCloudXP } = require("./userController");
  await awardCloudXP(post.author, 20);

  res.json({
    success: true,
    message: "Đã duyệt bài viết thành công",
    post,
  });
});

// @desc    [Admin] Từ chối bài viết | @route PUT /api/posts/:id/reject | @access Admin
const rejectPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error("Không tìm thấy bài viết");
  }

  post.status = "rejected";
  await post.save();

  res.json({
    success: true,
    message: "Đã từ chối bài viết",
    post,
  });
});

// @desc    Xóa bài viết | @route DELETE /api/posts/:id | @access Private
const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error("Không tìm thấy bài viết");
  }

  // Admin hoặc chính tác giả mới được xóa
  if (req.user.role !== "admin" && post.author.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Bạn không có quyền xóa bài viết này");
  }

  await Post.deleteOne({ _id: post._id });

  res.json({
    success: true,
    message: "Xóa bài viết thành công",
  });
});

// @desc    Thêm bình luận dưới bài viết | @route POST /api/posts/:id/comment | @access Private
const commentPost = asyncHandler(async (req, res) => {
  const { content } = req.body;

  if (!content || !content.trim()) {
    res.status(400);
    throw new Error("Nội dung bình luận không được để trống");
  }

  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error("Không tìm thấy bài viết");
  }

  // Chỉ cho phép bình luận trên bài đăng đã duyệt (status approved)
  if (post.status !== "approved") {
    res.status(400);
    throw new Error("Không thể bình luận trên bài viết chưa được duyệt");
  }

  const newComment = {
    author: req.user._id,
    authorName: req.user.name,
    content: content.trim(),
  };

  post.comments.push(newComment);
  await post.save();

  // Populate lại phần comment author để trả về frontend hiển thị avatar nếu cần
  const updatedPost = await Post.findById(post._id)
    .populate("comments.author", "name avatar role");

  res.status(201).json({
    success: true,
    message: "Bình luận thành công",
    comments: updatedPost.comments,
  });
});

// @desc    Thích / Bỏ thích bài viết | @route PUT /api/posts/:id/like | @access Private
const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    res.status(404);
    throw new Error("Không tìm thấy bài viết");
  }

  if (post.status !== "approved") {
    res.status(400);
    throw new Error("Không thể tương tác với bài viết chưa được duyệt");
  }

  const likedIndex = post.likes.indexOf(req.user._id);

  let liked = false;
  if (likedIndex === -1) {
    post.likes.push(req.user._id);
    liked = true;
    
    // Cộng 5 XP cho người thả tim
    const { awardCloudXP } = require("./userController");
    await awardCloudXP(req.user._id, 5);
  } else {
    post.likes.splice(likedIndex, 1);
    liked = false;
  }

  await post.save();

  res.json({
    success: true,
    liked,
    likesCount: post.likes.length,
  });
});

module.exports = {
  getPosts,
  getPostById,
  getAdminPosts,
  createPost,
  approvePost,
  rejectPost,
  deletePost,
  commentPost,
  likePost,
};
