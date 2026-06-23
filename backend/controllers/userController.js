const asyncHandler = require("express-async-handler");
const User = require("../models/User");
const Order = require("../models/Order");

// @desc  Xem profile | @route GET /api/users/profile | @access Private
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate("wishlist", "name images price salePrice stock");
  res.json({ success: true, user });
});

// @desc  Cập nhật profile | @route PUT /api/users/profile | @access Private
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, addresses } = req.body;
  const user = await User.findById(req.user._id);

  if (name)      user.name = name;
  if (phone)     user.phone = phone;
  if (addresses) user.addresses = addresses;
  if (req.file)  user.avatar = `/uploads/${req.file.filename}`;

  await user.save();
  res.json({ success: true, message: "Cập nhật thành công", user });
});

// @desc  Toggle wishlist | @route POST /api/users/wishlist/:productId | @access Private
const toggleWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const productId = req.params.productId;

  const idx = user.wishlist.indexOf(productId);
  let action;

  if (idx === -1) {
    user.wishlist.push(productId);
    action = "added";
  } else {
    user.wishlist.splice(idx, 1);
    action = "removed";
  }

  await user.save();
  res.json({ success: true, action, wishlist: user.wishlist });
});

// @desc  [Admin] Lấy tất cả users | @route GET /api/users | @access Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const filter = {};
  if (search) filter.$or = [
    { name:  { $regex: search, $options: "i" } },
    { email: { $regex: search, $options: "i" } },
  ];

  const total = await User.countDocuments(filter);
  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));

  res.json({ success: true, total, users });
});

// @desc  [Admin] Đổi role | @route PATCH /api/users/:id/role | @access Admin
const updateUserRole = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error("Không tìm thấy user"); }
  if (user._id.toString() === req.user._id.toString()) {
    res.status(400); throw new Error("Không thể tự thay đổi quyền của mình");
  }
  user.role = req.body.role === "admin" ? "admin" : "user";
  await user.save();
  res.json({ success: true, message: `Đã cập nhật role thành "${user.role}"`, user });
});

// @desc  [Admin] Khóa/mở TK | @route PATCH /api/users/:id/status | @access Admin
const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error("Không tìm thấy user"); }
  user.isActive = !user.isActive;
  await user.save();
  const msg = user.isActive ? "Đã mở khóa tài khoản" : "Đã khóa tài khoản";
  res.json({ success: true, message: msg, isActive: user.isActive });
});

// @desc  [Admin] Xóa người dùng | @route DELETE /api/users/:id | @access Admin
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("Không tìm thấy user");
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error("Không thể tự xóa tài khoản của mình");
  }

  // Kiểm tra đơn hàng hoạt động
  const activeOrdersCount = await Order.countDocuments({
    user: user._id,
    status: { $in: ["pending", "processing", "shipped"] }
  });

  if (activeOrdersCount > 0) {
    res.status(400);
    throw new Error("Không thể xóa người dùng đang có đơn hàng hoạt động");
  }

  // Nhóm các đơn hàng lịch sử của người dùng này thành ẩn danh (user = null) để bảo toàn doanh số
  await Order.updateMany({ user: user._id }, { $set: { user: null } });

  // Xóa user
  await User.deleteOne({ _id: user._id });

  res.json({ success: true, message: "Xóa người dùng thành công" });
});

const MASCOT_SKINS = {
  golden_glasses: { name: "Kính mát mạ vàng", cost: 150 },
  santa_hat:      { name: "Mũ Noel đỏ", cost: 250 },
  royal_crown:    { name: "Vương miện hoàng gia", cost: 400 },
  lucky_balloons: { name: "Bóng bay may mắn", cost: 200 }
};

const awardCloudXP = async (userId, amount) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;
    
    user.cloudPoints += amount;
    user.cloudXP += amount;
    
    const nextLevelXP = user.cloudLevel * 100;
    if (user.cloudXP >= nextLevelXP) {
      user.cloudLevel += 1;
    }
    await user.save();
  } catch (err) {
    console.error("awardCloudXP error:", err);
  }
};

// @desc  Mua phụ kiện mây | @route POST /api/users/mascot/buy | @access Private
const buyMascotSkin = asyncHandler(async (req, res) => {
  const { skinId } = req.body;
  
  if (!MASCOT_SKINS[skinId]) {
    res.status(400);
    throw new Error("Phụ kiện không hợp lệ");
  }
  
  const user = await User.findById(req.user._id);
  if (user.unlockedSkins.includes(skinId)) {
    res.status(400);
    throw new Error("Bạn đã sở hữu phụ kiện này");
  }
  
  const skin = MASCOT_SKINS[skinId];
  if (user.cloudPoints < skin.cost) {
    res.status(400);
    throw new Error("Không đủ điểm để mua phụ kiện này");
  }
  
  user.cloudPoints -= skin.cost;
  user.unlockedSkins.push(skinId);
  await user.save();
  
  res.json({ success: true, message: `Đã mở khóa phụ kiện ${skin.name}`, user });
});

// @desc  Trang bị/Tháo phụ kiện mây | @route POST /api/users/mascot/equip | @access Private
const equipMascotSkin = asyncHandler(async (req, res) => {
  const { skinId, action } = req.body;
  
  if (!MASCOT_SKINS[skinId]) {
    res.status(400);
    throw new Error("Phụ kiện không hợp lệ");
  }
  
  const user = await User.findById(req.user._id);
  if (!user.unlockedSkins.includes(skinId)) {
    res.status(400);
    throw new Error("Bạn chưa sở hữu phụ kiện này");
  }
  
  const idx = user.activeSkins.indexOf(skinId);
  if (action === "equip") {
    if (idx === -1) {
      user.activeSkins.push(skinId);
    }
  } else if (action === "unequip") {
    if (idx !== -1) {
      user.activeSkins.splice(idx, 1);
    }
  } else {
    res.status(400);
    throw new Error("Hành động không hợp lệ. Chỉ chấp nhận 'equip' hoặc 'unequip'");
  }
  
  await user.save();
  res.json({ success: true, message: action === "equip" ? "Đã trang bị phụ kiện" : "Đã tháo phụ kiện", user });
});

// @desc  [Admin] Tạo người dùng mới | @route POST /api/users | @access Admin
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Vui lòng nhập đầy đủ thông tin");
  }

  const userExists = await User.findOne({ email });
  if (userExists) {
    res.status(400);
    throw new Error("Email đã tồn tại trên hệ thống");
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || "user"
  });

  if (user) {
    res.status(201).json({
      success: true,
      message: "Tạo người dùng thành công",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } else {
    res.status(400);
    throw new Error("Dữ liệu người dùng không hợp lệ");
  }
});

module.exports = { 
  getProfile, 
  updateProfile, 
  toggleWishlist, 
  getAllUsers, 
  updateUserRole, 
  updateUserStatus, 
  deleteUser,
  awardCloudXP,
  buyMascotSkin,
  equipMascotSkin,
  createUser
};
