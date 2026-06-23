const express      = require("express");
const router       = express.Router();
const asyncHandler = require("express-async-handler");
const Order        = require("../models/Order");
const Product      = require("../models/Product");
const User         = require("../models/User");
const FlashSale    = require("../models/FlashSale");
const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// Tất cả routes đều yêu cầu admin
router.use(protect, adminOnly);

// ─── GET /api/admin/stats — Tổng quan dashboard ─────────────
router.get("/stats", asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const now = new Date();

  const [
    totalOrders,
    todayOrders,
    totalUsers,
    todayUsers,
    totalProducts,
    outOfStock,
    activeFlashSales,
    revenueResult,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: today } }),
    User.countDocuments({ role: "user" }),
    User.countDocuments({ role: "user", createdAt: { $gte: today } }),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, stock: 0 }),
    FlashSale.countDocuments({ active: true, endTime: { $gt: now } }),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalPrice" },
          maxVal: { $max: "$totalPrice" },
          minVal: { $min: "$totalPrice" },
          avgVal: { $avg: "$totalPrice" },
        }
      },
    ]),
  ]);

  const totalRevenue = revenueResult[0]?.total || 0;
  const maxOrderValue = revenueResult[0]?.maxVal || 0;
  const minOrderValue = revenueResult[0]?.minVal || 0;
  const avgOrderValue = Math.round(revenueResult[0]?.avgVal || 0);

  res.json({
    success: true,
    stats: {
      totalOrders, todayOrders,
      totalUsers,  todayUsers,
      totalProducts, outOfStock,
      activeFlashSales,
      totalRevenue,
      maxOrderValue,
      minOrderValue,
      avgOrderValue,
    },
  });
}));

// ─── GET /api/admin/revenue?period=7d|30d|12m|year ──────────
router.get("/revenue", asyncHandler(async (req, res) => {
  const { period = "7d" } = req.query;

  let groupFormat, startDate;
  const now = new Date();

  if (period === "7d") {
    startDate = new Date(now - 7 * 24 * 60 * 60 * 1000);
    groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
  } else if (period === "30d") {
    startDate = new Date(now - 30 * 24 * 60 * 60 * 1000);
    groupFormat = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
  } else if (period === "year") {
    startDate = new Date(0); // All time
    groupFormat = { $dateToString: { format: "%Y", date: "$createdAt" } };
  } else {
    // 12 tháng (mặc định)
    startDate = new Date(now.getFullYear(), 0, 1);
    groupFormat = { $dateToString: { format: "%Y-%m", date: "$createdAt" } };
  }

  const data = await Order.aggregate([
    {
      $match: {
        status: { $ne: "cancelled" },
        createdAt: { $gte: startDate },
      },
    },
    {
      $group: {
        _id:      groupFormat,
        revenue:  { $sum: "$totalPrice" },
        orders:   { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({ success: true, period, data });
}));

// ─── GET /api/admin/top-products — Top 5 sản phẩm bán chạy ─────────────
router.get("/top-products", asyncHandler(async (req, res) => {
  const topProducts = await Product.find({ isActive: true })
    .sort({ sold: -1 })
    .limit(5)
    .select("name images price salePrice sold stock");

  res.json({
    success: true,
    products: topProducts
  });
}));

// ─── Payment Settings Endpoints ──────────────────────────────
const PaymentSettings = require("../models/PaymentSettings");
const upload = require("../middleware/uploadMiddleware");

const getOrCreateSettings = async () => {
  let settings = await PaymentSettings.findOne();
  if (!settings) {
    settings = await PaymentSettings.create({
      momo: { enabled: false, accountName: "", phoneNumber: "", qrImageUrl: "" },
      banking: { enabled: false, bankName: "", accountNumber: "", accountHolder: "", transferContentPrefix: "WS" }
    });
  }
  return settings;
};

router.get("/payment-settings", asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  res.json({ success: true, settings });
}));

const updatePaymentSettings = asyncHandler(async (req, res) => {
  const {
    momoEnabled, momoAccountName, momoPhoneNumber, momoQrImageUrl,
    bankingEnabled, bankingBankName, bankingAccountNumber, bankingAccountHolder, bankingTransferContentPrefix
  } = req.body;

  const settings = await getOrCreateSettings();

  settings.momo.enabled = momoEnabled === "true" || momoEnabled === true;
  settings.momo.accountName = momoAccountName || "";
  settings.momo.phoneNumber = momoPhoneNumber || "";

  // Upload priority rule
  if (req.file) {
    settings.momo.qrImageUrl = `/uploads/${req.file.filename}`;
  } else if (momoQrImageUrl !== undefined) {
    settings.momo.qrImageUrl = momoQrImageUrl || "";
  }

  settings.banking.enabled = bankingEnabled === "true" || bankingEnabled === true;
  settings.banking.bankName = bankingBankName || "";
  settings.banking.accountNumber = bankingAccountNumber || "";
  settings.banking.accountHolder = bankingAccountHolder || "";
  settings.banking.transferContentPrefix = bankingTransferContentPrefix || "WS";

  await settings.save();
  res.json({ success: true, message: "Cập nhật cấu hình thanh toán thành công", settings });
});

router.put ("/payment-settings", upload.single("qrImage"), updatePaymentSettings);
router.post("/payment-settings", upload.single("qrImage"), updatePaymentSettings);

module.exports = router;
