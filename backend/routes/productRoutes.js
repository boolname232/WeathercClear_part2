const express = require("express");
const router  = express.Router();
const {
  getProducts, getProductById, getProductsByWeather,
  createProduct, updateProduct, deleteProduct,
} = require("../controllers/productController");
const { protect }    = require("../middleware/authMiddleware");
const { adminOnly }  = require("../middleware/adminMiddleware");
const upload         = require("../middleware/uploadMiddleware");

// Public
router.get("/",              getProducts);
router.get("/weather/:tag",  getProductsByWeather);   // ⭐ gợi ý theo thời tiết
router.get("/:id",           getProductById);

// Admin only
router.post  ("/",     protect, adminOnly, upload.array("images", 5), createProduct);
router.put   ("/:id",  protect, adminOnly, upload.array("images", 5), updateProduct);
router.delete("/:id",  protect, adminOnly, deleteProduct);

module.exports = router;
