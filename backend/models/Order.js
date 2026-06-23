const mongoose = require("mongoose");

// ─── Sub-schema: Item trong đơn hàng ────────────────────────
const orderItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  name:     { type: String, required: true },   // Snapshot tên lúc đặt
  image:    { type: String, required: true },   // Snapshot ảnh lúc đặt
  price:    { type: Number, required: true },   // Snapshot giá lúc đặt
  quantity: { type: Number, required: true, min: 1 },
}, { _id: false });

// ─── Sub-schema: Địa chỉ giao hàng ──────────────────────────
const shippingAddressSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  phone:    { type: String, required: true },
  street:   { type: String, required: true },
  city:     { type: String, required: true },
}, { _id: false });

// ─── Main schema ─────────────────────────────────────────────
const orderSchema = new mongoose.Schema(
  {
    orderCode: {
      type: String,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    items:           { type: [orderItemSchema], required: true },
    shippingAddress: { type: shippingAddressSchema, required: true },

    subtotal:    { type: Number, required: true },  // Tổng tiền hàng
    shippingFee: { type: Number, default: 30000 },  // Phí ship mặc định
    discount:    { type: Number, default: 0 },
    totalPrice:  { type: Number, required: true },  // Tổng thanh toán

    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending",
    },
    paymentMethod: {
      type: String,
      enum: ["cod", "banking", "momo"],
      default: "cod",
    },
    isPaid:   { type: Boolean, default: false },
    paidAt:   { type: Date },
    note:     { type: String, default: "" },

    // Lịch sử thay đổi trạng thái
    statusHistory: [
      {
        status:    String,
        changedAt: { type: Date, default: Date.now },
        note:      String,
      },
    ],
  },
  { timestamps: true }
);

// ─── Indexes ────────────────────────────────────────────────
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ orderCode: 1 }, { unique: true });

// ─── Pre-save: Tạo orderCode tự động ────────────────────────
orderSchema.pre("save", function (next) {
  if (!this.orderCode) {
    const year = new Date().getFullYear();
    const rand = Math.floor(10000 + Math.random() * 90000);
    this.orderCode = `WS-${year}-${rand}`;
  }
  // Ghi lại lịch sử khi status thay đổi
  if (this.isModified("status")) {
    this.statusHistory.push({ status: this.status });
  }
  next();
});

module.exports = mongoose.model("Order", orderSchema);
