const express = require("express");
const router = express.Router();
const {
  createSupportTicket,
  getUserActiveTicket,
  adminReply,
  getSupportTickets,
  getSupportTicketById,
  updateSupportTicketStatus,
  deleteSupportTicket,
} = require("../controllers/supportController");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// Tuyến đường cần đăng nhập (Private)
router.post("/", protect, createSupportTicket);
router.get("/active", protect, getUserActiveTicket);
router.get("/:id", protect, getSupportTicketById);

// Tuyến đường quản trị (Admin Only)
router.get("/", protect, adminOnly, getSupportTickets);
router.post("/:id/reply", protect, adminOnly, adminReply);
router.put("/:id", protect, updateSupportTicketStatus);
router.delete("/:id", protect, adminOnly, deleteSupportTicket);

module.exports = router;
