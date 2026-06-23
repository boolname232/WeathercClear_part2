const mongoose = require("mongoose");

const paymentSettingsSchema = new mongoose.Schema({
  momo: {
    enabled: { type: Boolean, default: false },
    accountName: { type: String, default: "" },
    phoneNumber: { type: String, default: "" },
    qrImageUrl: { type: String, default: "" },
  },
  banking: {
    enabled: { type: Boolean, default: false },
    bankName: { type: String, default: "" },
    accountNumber: { type: String, default: "" },
    accountHolder: { type: String, default: "" },
    transferContentPrefix: { type: String, default: "WS" },
  }
}, { timestamps: true });

module.exports = mongoose.model("PaymentSettings", paymentSettingsSchema);
