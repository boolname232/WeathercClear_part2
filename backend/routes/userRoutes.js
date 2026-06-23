const express = require("express");
const router  = express.Router();
const {
  getProfile, updateProfile, toggleWishlist,
  getAllUsers, updateUserRole, updateUserStatus, deleteUser,
  buyMascotSkin, equipMascotSkin, createUser
} = require("../controllers/userController");
const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const upload        = require("../middleware/uploadMiddleware");

router.get  ("/profile",               protect,            getProfile);
router.put  ("/profile",               protect, upload.single("avatar"), updateProfile);
router.post ("/wishlist/:productId",   protect,            toggleWishlist);

// Gamification mascot skins
router.post ("/mascot/buy",            protect,            buyMascotSkin);
router.post ("/mascot/equip",          protect,            equipMascotSkin);

// Admin
router.get  ("/",                      protect, adminOnly, getAllUsers);
router.post ("/",                      protect, adminOnly, createUser);
router.patch("/:id/role",              protect, adminOnly, updateUserRole);
router.patch("/:id/status",            protect, adminOnly, updateUserStatus);
router.delete("/:id",                  protect, adminOnly, deleteUser);

module.exports = router;
