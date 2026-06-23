// ════════════════════════════════════════════
// orderRoutes.js
// ════════════════════════════════════════════
const express = require("express");
const router  = express.Router();
const {
  createOrder, getMyOrders, getOrderById,
  cancelOrder, getAllOrders, updateOrderStatus,
} = require("../controllers/orderController");
const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

const PaymentSettings = require("../models/PaymentSettings");
const asyncHandler = require("express-async-handler");

router.post("/",                protect,              createOrder);
router.get ("/my",              protect,              getMyOrders);
router.get ("/payment-settings", protect,             asyncHandler(async (req, res) => {
  let settings = await PaymentSettings.findOne();
  if (!settings) {
    settings = await PaymentSettings.create({
      momo: { enabled: false, accountName: "", phoneNumber: "", qrImageUrl: "" },
      banking: { enabled: false, bankName: "", accountNumber: "", accountHolder: "", transferContentPrefix: "WS" }
    });
  }
  res.json({ success: true, settings });
}));
router.get ("/:id",             protect,              getOrderById);
router.patch("/:id/cancel",     protect,              cancelOrder);
router.get  ("/",               protect, adminOnly,   getAllOrders);
router.patch("/:id/status",     protect, adminOnly,   updateOrderStatus);

module.exports = router;
