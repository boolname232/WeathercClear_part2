const asyncHandler = require("express-async-handler");
const Order = require("../models/Order");
const Product = require("../models/Product");

// ─────────────────────────────────────────────────────────────
// @desc    Tạo đơn hàng mới
// @route   POST /api/orders
// @access  Private
// ─────────────────────────────────────────────────────────────
const createOrder = asyncHandler(async (req, res) => {
  const { items, shippingAddress, paymentMethod, note } = req.body;

  if (!items || items.length === 0) {
    res.status(400);
    throw new Error("Giỏ hàng trống");
  }

  // Verify sản phẩm + tính giá thực tế từ DB (tránh gian lận giá)
  const orderItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await Product.findById(item.product);

    if (!product || !product.isActive) {
      res.status(404);
      throw new Error(`Sản phẩm không tồn tại hoặc đã ngừng bán`);
    }

    if (product.stock < item.quantity) {
      res.status(400);
      throw new Error(`Sản phẩm "${product.name}" không đủ số lượng (còn ${product.stock})`);
    }

    const realPrice = product.salePrice || product.price;
    subtotal += realPrice * item.quantity;

    orderItems.push({
      product:  product._id,
      name:     product.name,
      image:    product.images[0],
      price:    realPrice,
      quantity: item.quantity,
    });
  }

  const shippingFee = subtotal >= 500000 ? 0 : 30000; // Freeship đơn từ 500k
  const totalPrice = subtotal + shippingFee;

  // Tạo đơn hàng
  const order = await Order.create({
    user:            req.user._id,
    items:           orderItems,
    shippingAddress,
    subtotal,
    shippingFee,
    totalPrice,
    paymentMethod:   paymentMethod || "cod",
    note:            note || "",
  });

  // Trừ tồn kho + tăng sold
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity, sold: item.quantity },
    });
  }

  // Cộng 100 XP cho người dùng khi mua hàng thành công
  const { awardCloudXP } = require("./userController");
  await awardCloudXP(req.user._id, 100);

  res.status(201).json({
    success: true,
    message: "Đặt hàng thành công",
    order,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Lịch sử đơn hàng của user
// @route   GET /api/orders/my
// @access  Private
// ─────────────────────────────────────────────────────────────
const getMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  const filter = { user: req.user._id };
  if (status) filter.status = status;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));

  res.json({
    success: true,
    total,
    totalPages: Math.ceil(total / limit),
    currentPage: Number(page),
    orders,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Chi tiết đơn hàng
// @route   GET /api/orders/:id
// @access  Private
// ─────────────────────────────────────────────────────────────
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("user", "name email phone");

  if (!order) {
    res.status(404);
    throw new Error("Không tìm thấy đơn hàng");
  }

  // User chỉ xem được đơn của mình, admin xem được tất cả
  if (
    order.user._id.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ) {
    res.status(403);
    throw new Error("Bạn không có quyền xem đơn hàng này");
  }

  res.json({ success: true, order });
});

// ─────────────────────────────────────────────────────────────
// @desc    Hủy đơn hàng (chỉ khi pending)
// @route   PATCH /api/orders/:id/cancel
// @access  Private
// ─────────────────────────────────────────────────────────────
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    res.status(404);
    throw new Error("Không tìm thấy đơn hàng");
  }

  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Bạn không có quyền hủy đơn hàng này");
  }

  if (order.status !== "pending") {
    res.status(400);
    throw new Error(`Không thể hủy đơn hàng ở trạng thái "${order.status}"`);
  }

  order.status = "cancelled";
  await order.save();

  // Hoàn lại tồn kho
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, sold: -item.quantity },
    });
  }

  res.json({ success: true, message: "Hủy đơn hàng thành công", order });
});

// ─────────────────────────────────────────────────────────────
// @desc    [Admin] Lấy tất cả đơn hàng
// @route   GET /api/orders
// @access  Admin
// ─────────────────────────────────────────────────────────────
const getAllOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));

  res.json({
    success: true,
    total,
    totalPages: Math.ceil(total / limit),
    currentPage: Number(page),
    orders,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    [Admin] Cập nhật trạng thái đơn hàng
// @route   PATCH /api/orders/:id/status
// @access  Admin
// ─────────────────────────────────────────────────────────────
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note, isPaid } = req.body;
  const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

  if (!validStatuses.includes(status)) {
    res.status(400);
    throw new Error("Trạng thái không hợp lệ");
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Không tìm thấy đơn hàng");
  }

  order.status = status;
  if (status === "delivered") {
    order.isPaid = true;
    order.paidAt = order.paidAt || new Date();
  }
  if (isPaid !== undefined) {
    order.isPaid = !!isPaid;
    if (order.isPaid && !order.paidAt) {
      order.paidAt = new Date();
    }
  }
  if (note) {
    if (order.statusHistory.length > 0) {
      order.statusHistory[order.statusHistory.length - 1].note = note;
    }
  }

  await order.save();

  res.json({
    success: true,
    message: `Cập nhật trạng thái thành "${status}"`,
    order,
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
};
