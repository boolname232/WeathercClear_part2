const asyncHandler = require("express-async-handler");
const FlashSale = require("../models/FlashSale");

// @desc    Lấy danh sách các flash sale đang hoạt động
// @route   GET /api/flash-sale
// @access  Public
const getActiveFlashSales = asyncHandler(async (req, res) => {
  const now = new Date();
  const sales = await FlashSale.find({
    active: true,
    endTime: { $gt: now },
  }).sort({ createdAt: -1 });

  res.json({
    success: true,
    sales,
  });
});

// @desc    Tạo mới hoặc cập nhật flash sale theo danh mục
// @route   PUT /api/flash-sale
// @access  Admin
const upsertFlashSale = asyncHandler(async (req, res) => {
  const { title, category, discount, endTime, active } = req.body;

  if (!title || !category || !discount || !endTime) {
    res.status(400);
    throw new Error("Vui lòng nhập đầy đủ thông tin: title, category, discount, endTime");
  }

  // Tìm flash sale cũ cùng danh mục
  let sale = await FlashSale.findOne({ category });

  if (sale) {
    sale.title = title;
    sale.discount = Number(discount);
    sale.endTime = new Date(endTime);
    if (active !== undefined) {
      sale.active = active === "true" || active === true;
    } else {
      sale.active = true;
    }
    sale.createdBy = req.user._id;
    await sale.save();
  } else {
    sale = await FlashSale.create({
      title,
      category,
      discount: Number(discount),
      endTime: new Date(endTime),
      active: active !== undefined ? (active === "true" || active === true) : true,
      createdBy: req.user._id,
    });
  }

  res.json({
    success: true,
    message: "Cập nhật cấu hình flash sale thành công",
    sale,
  });
});

// @desc    Hủy kích hoạt flash sale theo ID
// @route   DELETE /api/flash-sale/:id
// @access  Admin
const deactivateFlashSale = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const sale = await FlashSale.findById(id);
  if (!sale) {
    res.status(404);
    throw new Error("Không tìm thấy cấu hình flash sale yêu cầu");
  }

  sale.active = false;
  await sale.save();

  res.json({
    success: true,
    message: "Đã tắt flash sale thành công",
    sale,
  });
});

module.exports = {
  getActiveFlashSales,
  upsertFlashSale,
  deactivateFlashSale,
};
