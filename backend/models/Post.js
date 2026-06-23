const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: [true, "Nội dung bình luận không được để trống"],
      trim: true,
    },
  },
  {
    timestamps: true, // Tự động thêm createdAt và updatedAt cho bình luận
  }
);

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      required: function () {
        return this.type === "news";
      },
    },
    summary: {
      type: String,
      trim: true,
    },
    content: {
      type: String,
      required: [true, "Nội dung bài đăng không được để trống"],
      trim: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    authorName: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["news", "chat"],
      default: "chat",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: function () {
        return this.type === "news" ? "approved" : "pending";
      },
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    comments: [commentSchema],
    color: {
      type: String,
      default: "default",
    },
    image: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true, // Tự động thêm createdAt và updatedAt cho bài đăng
  }
);

// Index để truy vấn nhanh bài đăng theo loại và trạng thái đã duyệt
postSchema.index({ type: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
