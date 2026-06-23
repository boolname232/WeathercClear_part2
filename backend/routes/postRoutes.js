const express = require("express");
const router = express.Router();
const {
  getPosts,
  getPostById,
  getAdminPosts,
  createPost,
  approvePost,
  rejectPost,
  deletePost,
  commentPost,
  likePost,
} = require("../controllers/postController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Tuyến đường công khai (Public)
router.get("/", getPosts);
router.get("/:id", getPostById);

// Tuyến đường cần đăng nhập (Private)
router.post("/", protect, upload.single("image"), createPost);
router.delete("/:id", protect, deletePost);
router.post("/:id/comment", protect, commentPost);
router.put("/:id/like", protect, likePost);

// Tuyến đường quản trị (Admin Only)
router.get("/admin/all", protect, adminOnly, getAdminPosts);
router.put("/:id/approve", protect, adminOnly, approvePost);
router.put("/:id/reject", protect, adminOnly, rejectPost);

module.exports = router;
