const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// ─────────────────────────────────────────────────────────────
// @desc    Đăng ký tài khoản
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Validate input
  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Vui lòng điền đầy đủ thông tin");
  }

  // Kiểm tra email đã tồn tại chưa
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    res.status(400);
    throw new Error("Email đã được sử dụng");
  }

  // Tạo user mới (password sẽ được hash trong pre-save hook)
  const user = await User.create({ name, email, password });

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: "Đăng ký thành công",
    token,
    user: {
      _id:   user._id,
      name:  user.name,
      email: user.email,
      role:  user.role,
    },
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Đăng nhập
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Vui lòng nhập email và mật khẩu");
  }

  // Lấy user kèm password (select: false nên phải .select("+password"))
  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  if (!user) {
    res.status(401);
    throw new Error("Email hoặc mật khẩu không đúng");
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error("Tài khoản đã bị khóa");
  }

  // So sánh password
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    res.status(401);
    throw new Error("Email hoặc mật khẩu không đúng");
  }

  // Check daily login
  const today = new Date().toDateString();
  const lastLogin = user.lastLoginDate ? new Date(user.lastLoginDate).toDateString() : null;
  
  if (lastLogin !== today) {
    user.lastLoginDate = new Date();
    user.cloudPoints += 10;
    user.cloudXP += 10;
    
    const nextLevelXP = user.cloudLevel * 100;
    if (user.cloudXP >= nextLevelXP) {
      user.cloudLevel += 1;
    }
    await user.save();
  }

  const token = generateToken(user._id, user.role);

  res.json({
    success: true,
    message: "Đăng nhập thành công",
    token,
    user: {
      _id:    user._id,
      name:   user.name,
      email:  user.email,
      role:   user.role,
      avatar: user.avatar,
    },
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Lấy thông tin user đang đăng nhập
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  // req.user đã được gắn bởi authMiddleware
  const user = await User.findById(req.user._id).populate("wishlist", "name images price salePrice");

  // Check daily login during getMe
  const today = new Date().toDateString();
  const lastLogin = user.lastLoginDate ? new Date(user.lastLoginDate).toDateString() : null;
  
  let loginBonus = false;
  if (lastLogin !== today) {
    user.lastLoginDate = new Date();
    user.cloudPoints += 10;
    user.cloudXP += 10;
    
    const nextLevelXP = user.cloudLevel * 100;
    if (user.cloudXP >= nextLevelXP) {
      user.cloudLevel += 1;
    }
    await user.save();
    loginBonus = true;
  }

  res.json({
    success: true,
    user,
    loginBonus,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Đổi mật khẩu
// @route   PUT /api/auth/change-password
// @access  Private
// ─────────────────────────────────────────────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("Vui lòng nhập đầy đủ thông tin");
  }

  if (newPassword.length < 6) {
    res.status(400);
    throw new Error("Mật khẩu mới ít nhất 6 ký tự");
  }

  const user = await User.findById(req.user._id).select("+password");
  const isMatch = await user.matchPassword(currentPassword);

  if (!isMatch) {
    res.status(401);
    throw new Error("Mật khẩu hiện tại không đúng");
  }

  user.password = newPassword; // pre-save hook sẽ hash lại
  await user.save();

  res.json({
    success: true,
    message: "Đổi mật khẩu thành công",
  });
});

module.exports = { register, login, getMe, changePassword };
