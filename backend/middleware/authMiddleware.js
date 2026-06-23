const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

/**
 * Bảo vệ route — yêu cầu đăng nhập
 * Header: Authorization: Bearer <token>
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Lấy token từ Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    res.status(401);
    throw new Error("Bạn chưa đăng nhập, vui lòng đăng nhập để tiếp tục");
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Lấy user từ DB (không lấy password)
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      res.status(401);
      throw new Error("Token không hợp lệ — user không tồn tại");
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error("Tài khoản đã bị khóa, vui lòng liên hệ hỗ trợ");
    }

    req.user = user; // Gắn user vào request
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      res.status(401);
      throw new Error("Token không hợp lệ");
    }
    if (error.name === "TokenExpiredError") {
      res.status(401);
      throw new Error("Token đã hết hạn, vui lòng đăng nhập lại");
    }
    throw error;
  }
});

module.exports = { protect };
