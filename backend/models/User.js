const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const addressSchema = new mongoose.Schema({
  label:     { type: String, default: "Nhà" },  // "Nhà", "Công ty"...
  fullName:  { type: String, required: true },
  phone:     { type: String, required: true },
  street:    { type: String, required: true },
  city:      { type: String, required: true },
  isDefault: { type: Boolean, default: false },
}, { _id: true });

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Vui lòng nhập họ tên"],
      trim: true,
      maxlength: [50, "Tên không quá 50 ký tự"],
    },
    email: {
      type: String,
      required: [true, "Vui lòng nhập email"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Email không hợp lệ"],
    },
    password: {
      type: String,
      required: [true, "Vui lòng nhập mật khẩu"],
      minlength: [6, "Mật khẩu ít nhất 6 ký tự"],
      select: false, // Không trả về password khi query mặc định
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    avatar: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      default: "",
    },
    addresses: [addressSchema],
    wishlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    cloudPoints: {
      type: Number,
      default: 0,
    },
    cloudXP: {
      type: Number,
      default: 0,
    },
    cloudLevel: {
      type: Number,
      default: 1,
    },
    unlockedSkins: [
      {
        type: String,
      },
    ],
    activeSkins: [
      {
        type: String,
      },
    ],
    lastLoginDate: {
      type: Date,
    },
  },
  {
    timestamps: true, // tự động thêm createdAt, updatedAt
  }
);

// ─── Index ──────────────────────────────────────────────────
userSchema.index({ email: 1 });

// ─── Pre-save: Hash password ─────────────────────────────────
userSchema.pre("save", async function (next) {
  // Chỉ hash khi password thay đổi
  if (!this.isModified("password")) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ─── Method: So sánh password ────────────────────────────────
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// ─── Method: Trả về object không có password ─────────────────
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
