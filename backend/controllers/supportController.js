const asyncHandler = require("express-async-handler");
const Support = require("../models/Support");

// @desc    Gửi tin nhắn hoặc tạo yêu cầu hỗ trợ mới (khách hàng) | @route POST /api/support | @access Private
const createSupportTicket = asyncHandler(async (req, res) => {
  const { topic = "other", message } = req.body;

  if (!message || !message.trim()) {
    res.status(400);
    throw new Error("Nội dung tin nhắn không được để trống");
  }

  // Tìm kiếm phiên chat đang hoạt động (pending) của user này
  let ticket = await Support.findOne({ user: req.user._id, status: "pending" });

  if (!ticket) {
    // Nếu chưa có, tạo mới phiên hỗ trợ và chèn tin nhắn của user cùng với chatbot chào mừng
    ticket = new Support({
      user: req.user._id,
      topic,
      status: "pending",
      messages: [],
    });

    // Chèn tin nhắn đầu tiên của user
    ticket.messages.push({
      sender: "user",
      senderName: req.user.name,
      text: message.trim(),
    });

    // Chèn 2 tin nhắn tự động của chatbot
    ticket.messages.push({
      sender: "bot",
      senderName: "WeatherBot 🤖",
      text: "Chào bạn! Cảm ơn bạn đã liên hệ với WeatherClear. Tôi là trợ lý ảo WeatherBot 🤖. Yêu cầu của bạn đang được chuyển đến nhân viên hỗ trợ.",
    });

    ticket.messages.push({
      sender: "bot",
      senderName: "WeatherBot 🤖",
      text: "Trong lúc chờ nhân viên hỗ trợ trực tiếp, bạn vui lòng mô tả chi tiết lỗi hoặc cung cấp mã đơn hàng (nếu có) nhé!",
    });
  } else {
    // Nếu đã có phiên đang chạy, chỉ chèn thêm tin nhắn của user
    ticket.messages.push({
      sender: "user",
      senderName: req.user.name,
      text: message.trim(),
    });
  }

  await ticket.save();

  res.status(201).json({
    success: true,
    message: "Đã gửi tin nhắn thành công",
    ticket,
  });
});

// @desc    Lấy phiên chat đang hoạt động của khách hàng hiện tại | @route GET /api/support/active | @access Private
const getUserActiveTicket = asyncHandler(async (req, res) => {
  const ticket = await Support.findOne({ user: req.user._id, status: "pending" });
  res.json({
    success: true,
    ticket: ticket || null,
  });
});

// @desc    [Admin] Trả lời tin nhắn hỗ trợ | @route POST /api/support/:id/reply | @access Admin
const adminReply = asyncHandler(async (req, res) => {
  const { message } = req.body;

  if (!message || !message.trim()) {
    res.status(400);
    throw new Error("Nội dung tin nhắn trả lời không được để trống");
  }

  const ticket = await Support.findById(req.params.id);

  if (!ticket) {
    res.status(404);
    throw new Error("Không tìm thấy cuộc trò chuyện hỗ trợ");
  }

  // Thêm tin nhắn của Admin
  ticket.messages.push({
    sender: "admin",
    senderName: req.user.name,
    text: message.trim(),
  });

  await ticket.save();

  res.json({
    success: true,
    message: "Gửi phản hồi thành công",
    ticket,
  });
});

// @desc    [Admin] Lấy danh sách tất cả các cuộc trò chuyện | @route GET /api/support | @access Admin
const getSupportTickets = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 50 } = req.query;
  const filter = {};

  if (status) {
    filter.status = status;
  }

  const total = await Support.countDocuments(filter);
  const tickets = await Support.find(filter)
    .sort({ updatedAt: -1 }) // Sắp xếp theo phiên cập nhật mới nhất ở đầu
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .populate("user", "name email phone");

  res.json({
    success: true,
    total,
    page: Number(page),
    limit: Number(limit),
    tickets,
  });
});

// @desc    Lấy lịch sử cuộc trò chuyện theo ID | @route GET /api/support/:id | @access Private/Admin
const getSupportTicketById = asyncHandler(async (req, res) => {
  const ticket = await Support.findById(req.params.id)
    .populate("user", "name email phone");

  if (!ticket) {
    res.status(404);
    throw new Error("Không tìm thấy cuộc trò chuyện hỗ trợ");
  }

  // Bảo vệ: Chỉ Admin hoặc chính User sở hữu mới được xem
  if (req.user.role !== "admin" && ticket.user._id.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Bạn không có quyền truy cập cuộc trò chuyện này");
  }

  res.json({
    success: true,
    ticket,
  });
});

// @desc    [Admin] Thay đổi trạng thái cuộc trò chuyện (Giải quyết / Khôi phục) | @route PUT /api/support/:id | @access Admin
const updateSupportTicketStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!status || !["pending", "resolved"].includes(status)) {
    res.status(400);
    throw new Error("Trạng thái không hợp lệ");
  }

  const ticket = await Support.findById(req.params.id);

  if (!ticket) {
    res.status(404);
    throw new Error("Không tìm thấy yêu cầu hỗ trợ");
  }

  // Bảo vệ: Chỉ Admin hoặc chính User sở hữu mới được cập nhật trạng thái cuộc trò chuyện
  if (req.user.role !== "admin" && ticket.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Bạn không có quyền cập nhật trạng thái cuộc trò chuyện này");
  }

  ticket.status = status;
  await ticket.save();

  res.json({
    success: true,
    message: `Đã cập nhật trạng thái cuộc trò chuyện thành ${status === 'resolved' ? 'Đã giải quyết' : 'Chờ xử lý'}`,
    ticket,
  });
});

// @desc    [Admin] Xóa vĩnh viễn cuộc trò chuyện | @route DELETE /api/support/:id | @access Admin
const deleteSupportTicket = asyncHandler(async (req, res) => {
  const ticket = await Support.findById(req.params.id);

  if (!ticket) {
    res.status(404);
    throw new Error("Không tìm thấy cuộc trò chuyện");
  }

  await Support.deleteOne({ _id: ticket._id });

  res.json({
    success: true,
    message: "Xóa cuộc trò chuyện thành công",
  });
});

module.exports = {
  createSupportTicket,
  getUserActiveTicket,
  adminReply,
  getSupportTickets,
  getSupportTicketById,
  updateSupportTicketStatus,
  deleteSupportTicket,
};
