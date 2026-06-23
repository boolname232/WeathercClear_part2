const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ["user", "admin", "bot"],
      required: true,
    },
    senderName: {
      type: String,
      default: "User",
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const supportSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    topic: {
      type: String,
      required: true,
      enum: ["order", "account", "product", "other"],
    },
    status: {
      type: String,
      enum: ["pending", "resolved"],
      default: "pending",
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  }
);

supportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Support", supportSchema);
