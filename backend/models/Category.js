const mongoose = require("mongoose");
const slugify = require("slugify");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Vui lòng nhập tên danh mục"],
      unique: true,
      trim: true,
      maxlength: [50, "Tên không quá 50 ký tự"],
    },
    slug: {
      type: String,
      unique: true,
    },
    icon:        { type: String, default: "🏷️" },
    description: { type: String, default: "" },
    isActive:    { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ─── Pre-save: Tạo slug ──────────────────────────────────────
categorySchema.pre("save", function (next) {
  if (this.isModified("name")) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

module.exports = mongoose.model("Category", categorySchema);
