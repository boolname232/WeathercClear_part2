const express = require("express");
const router = express.Router();
const {
  getActiveFlashSales,
  upsertFlashSale,
  deactivateFlashSale,
} = require("../controllers/flashSaleController");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// GET /api/flash-sale - Công khai, lấy các flash sale đang chạy
router.get("/", getActiveFlashSales);

// PUT /api/flash-sale - Yêu cầu quyền admin
router.put("/", protect, adminOnly, upsertFlashSale);

// DELETE /api/flash-sale/:id - Yêu cầu quyền admin
router.delete("/:id", protect, adminOnly, deactivateFlashSale);

module.exports = router;
