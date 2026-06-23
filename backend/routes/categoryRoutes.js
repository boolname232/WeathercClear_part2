const express    = require("express");
const router     = express.Router();
const asyncHandler = require("express-async-handler");
const Category   = require("../models/Category");
const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// GET all
router.get("/", asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, categories });
}));

// POST create
router.post("/", protect, adminOnly, asyncHandler(async (req, res) => {
  const cat = await Category.create(req.body);
  res.status(201).json({ success: true, category: cat });
}));

// PUT update
router.put("/:id", protect, adminOnly, asyncHandler(async (req, res) => {
  const cat = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!cat) { res.status(404); throw new Error("Không tìm thấy danh mục"); }
  res.json({ success: true, category: cat });
}));

// DELETE
router.delete("/:id", protect, adminOnly, asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) { res.status(404); throw new Error("Không tìm thấy danh mục"); }
  cat.isActive = false;
  await cat.save();
  res.json({ success: true, message: "Đã ẩn danh mục" });
}));

module.exports = router;
