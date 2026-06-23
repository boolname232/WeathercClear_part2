/**
 * Chỉ cho phép admin truy cập
 * Phải dùng sau middleware protect
 */
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  res.status(403).json({
    success: false,
    message: "Bạn không có quyền thực hiện hành động này (Admin only)",
  });
};

module.exports = { adminOnly };
