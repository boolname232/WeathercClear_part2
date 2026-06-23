/**
 * Global error handler — đặt cuối cùng trong server.js
 * Bắt tất cả lỗi từ asyncHandler và throw new Error()
 */
const errorMiddleware = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || "Lỗi máy chủ nội bộ";

  // Mongoose: CastError (ObjectId không hợp lệ)
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 404;
    message = "Không tìm thấy tài nguyên";
  }

  // Multer: File too large
  if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "Kích thước ảnh quá lớn (tối đa 20MB)";
  }

  // Mongoose: Duplicate key (email đã tồn tại...)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} đã tồn tại, vui lòng dùng giá trị khác`;
  }

  // Mongoose: Validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Chỉ hiện stack trace ở môi trường development
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = errorMiddleware;
