const mongoose = require("mongoose");

const flashSaleSchema = new mongoose.Schema(
  {
    active: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      required: [true, "Vui lòng chọn danh mục thời tiết"],
      enum: {
        values: ["rain", "sunny", "cold", "all"],
        message: "Danh mục flash sale không hợp lệ",
      },
    },
    discount: {
      type: Number,
      required: [true, "Vui lòng nhập phần trăm giảm giá"],
      min: [1, "Giảm giá tối thiểu 1%"],
      max: [99, "Giảm giá tối đa 99%"],
    },
    endTime: {
      type: Date,
      required: [true, "Vui lòng chọn thời gian kết thúc"],
    },
    title: {
      type: String,
      required: [true, "Vui lòng nhập tiêu đề khuyến mãi"],
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("FlashSale", flashSaleSchema);
