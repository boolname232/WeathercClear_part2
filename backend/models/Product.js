const mongoose = require("mongoose");
const slugify = require("slugify");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên sản phẩm"],
      trim: true,
      maxlength: [200, "Tên không quá 200 ký tự"],
    },
    slug: {
      type: String,
      unique: true,
    },
    description: {
      type: String,
      required: [true, "Vui lòng nhập mô tả sản phẩm"],
    },
    price: {
      type: Number,
      required: [true, "Vui lòng nhập giá sản phẩm"],
      min: [0, "Giá không được âm"],
    },
    salePrice: {
      type: Number,
      default: null, // null = không giảm giá
      min: [0, "Giá sale không được âm"],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Vui lòng chọn danh mục"],
    },
    brand: {
      type: String,
      default: "",
    },
    specifications: {
      type: String,
      default: "",
    },
    originAddress: {
      type: String,
      default: "",
    },

    // ⭐ Core feature: Tags thời tiết
    weatherTags: {
      type: [String],
      enum: {
        values: ["rain", "sunny", "cold", "windy", "all"],
        message: "weatherTag không hợp lệ",
      },
      required: [true, "Vui lòng chọn ít nhất 1 weather tag"],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "Phải có ít nhất 1 weather tag",
      },
    },

    images: {
      type: [String],
      required: [true, "Vui lòng thêm ít nhất 1 ảnh"],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "Phải có ít nhất 1 ảnh",
      },
    },
    stock: {
      type: Number,
      required: [true, "Vui lòng nhập số lượng tồn kho"],
      min: [0, "Tồn kho không được âm"],
      default: 0,
    },
    sold: {
      type: Number,
      default: 0,
    },
    ratings: {
      avg:   { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON:   { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ────────────────────────────────────────────────
productSchema.index({ name: "text", description: "text" }); // Full-text search
productSchema.index({ weatherTags: 1 });                     // Gợi ý theo thời tiết
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ sold: -1 });                           // Sort bán chạy

// ─── Virtual: Giá hiển thị (sale hoặc gốc) ──────────────────
productSchema.virtual("displayPrice").get(function () {
  return this.salePrice && this.salePrice < this.price
    ? this.salePrice
    : this.price;
});

// ─── Virtual: Phần trăm giảm giá ────────────────────────────
productSchema.virtual("discountPercent").get(function () {
  if (!this.salePrice || this.salePrice >= this.price) return 0;
  return Math.round(((this.price - this.salePrice) / this.price) * 100);
});

// ─── Pre-save: Tự tạo slug từ tên ───────────────────────────
productSchema.pre("save", function (next) {
  if (this.isModified("name")) {
    this.slug = slugify(this.name, {
      lower: true,
      strict: true,
      locale: "vi",
    }) + "-" + Date.now();
  }
  next();
});

module.exports = mongoose.model("Product", productSchema);
