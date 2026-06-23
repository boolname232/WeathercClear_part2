const jwt = require("jsonwebtoken");

/**
 * Tạo JWT token từ userId và role
 * @param {string} id - MongoDB ObjectId của user
 * @param {string} role - "user" | "admin"
 * @returns {string} JWT token
 */
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "7d" }
  );
};

module.exports = generateToken;
