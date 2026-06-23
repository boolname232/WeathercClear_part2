const asyncHandler = require("express-async-handler");
const Product = require("../models/Product");

// ─────────────────────────────────────────────────────────────
// @desc    Lấy danh sách sản phẩm (filter, search, sort, paginate)
// @route   GET /api/products
// @access  Public
// ─────────────────────────────────────────────────────────────
const getProducts = asyncHandler(async (req, res) => {
  const {
    keyword,
    category,
    weatherTag,
    brand,
    minPrice,
    maxPrice,
    sort = "-createdAt",
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  // Full-text search
  if (keyword) {
    filter.$text = { $search: keyword };
  }

  // Lọc theo danh mục
  if (category) filter.category = category;

  // Lọc theo weather tag
  if (weatherTag) filter.weatherTags = { $in: [weatherTag] };

  // Lọc theo nhãn hiệu
  if (brand) filter.brand = brand;

  // Lọc theo khoảng giá
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const total = await Product.countDocuments(filter);
  const totalPages = Math.ceil(total / Number(limit));
  const skip = (Number(page) - 1) * Number(limit);

  const products = await Product.find(filter)
    .populate("category", "name slug icon")
    .sort(sort)
    .skip(skip)
    .limit(Number(limit));

  res.json({
    success: true,
    total,
    totalPages,
    currentPage: Number(page),
    products,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Lấy chi tiết một sản phẩm
// @route   GET /api/products/:id
// @access  Public
// ─────────────────────────────────────────────────────────────
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate("category", "name slug icon");

  if (!product || !product.isActive) {
    res.status(404);
    throw new Error("Không tìm thấy sản phẩm");
  }

  res.json({ success: true, product });
});

// ─────────────────────────────────────────────────────────────
// @desc    Gợi ý sản phẩm theo weatherTag ⭐ Core feature
// @route   GET /api/products/weather/:tag
// @access  Public
// ─────────────────────────────────────────────────────────────
const getProductsByWeather = asyncHandler(async (req, res) => {
  const { tag } = req.params;
  const validTags = ["rain", "sunny", "cold", "windy", "all"];

  if (!validTags.includes(tag)) {
    res.status(400);
    throw new Error("Weather tag không hợp lệ");
  }

  // Lấy SP có tag phù hợp HOẶC tag "all", sắp xếp theo bán chạy
  const products = await Product.find({
    weatherTags: { $in: [tag, "all"] },
    isActive: true,
    stock: { $gt: 0 },
  })
    .populate("category", "name icon")
    .sort({ sold: -1 })
    .limit(8);

  res.json({
    success: true,
    tag,
    count: products.length,
    products,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Tạo sản phẩm mới
// @route   POST /api/products
// @access  Admin
// ─────────────────────────────────────────────────────────────
const createProduct = asyncHandler(async (req, res) => {
  req.body.weatherTags = req.body.weatherTags || req.body["weatherTags[]"];
  const { name, description, price, salePrice, category, weatherTags, stock, brand, specifications, originAddress } = req.body;

  // Xử lý ảnh: ưu tiên file upload, sau đó tới image URL
  let images = [];
  if (req.files && req.files.length > 0) {
    images = req.files.map((f) => `/uploads/${f.filename}`);
  } else if (req.body.imageUrl) {
    if (Array.isArray(req.body.imageUrl)) {
      images = req.body.imageUrl.filter(Boolean);
    } else if (typeof req.body.imageUrl === "string" && req.body.imageUrl.trim()) {
      images = [req.body.imageUrl.trim()];
    }
  } else if (req.body.images) {
    images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
  }

  if (images.length === 0) {
    res.status(400);
    throw new Error("Vui lòng thêm ít nhất 1 ảnh sản phẩm");
  }

  // weatherTags có thể gửi dạng string hoặc array
  const tags = Array.isArray(weatherTags)
    ? weatherTags
    : weatherTags?.split(",").map((t) => t.trim()) || [];

  const product = await Product.create({
    name, description, price,
    salePrice: salePrice || null,
    category, weatherTags: tags,
    images, stock,
    brand: brand || "",
    specifications: specifications || "",
    originAddress: originAddress || "",
  });

  res.status(201).json({
    success: true,
    message: "Tạo sản phẩm thành công",
    product,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Cập nhật sản phẩm
// @route   PUT /api/products/:id
// @access  Admin
// ─────────────────────────────────────────────────────────────
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Không tìm thấy sản phẩm");
  }

  // Xử lý ảnh mới: ưu tiên file upload, sau đó tới dán URL ảnh
  if (req.files && req.files.length > 0) {
    req.body.images = req.files.map((f) => `/uploads/${f.filename}`);
  } else if (req.body.imageUrl) {
    if (Array.isArray(req.body.imageUrl)) {
      req.body.images = req.body.imageUrl.filter(Boolean);
    } else if (typeof req.body.imageUrl === "string" && req.body.imageUrl.trim()) {
      req.body.images = [req.body.imageUrl.trim()];
    }
  }

  req.body.weatherTags = req.body.weatherTags || req.body["weatherTags[]"];

  // Xử lý weatherTags
  if (req.body.weatherTags && typeof req.body.weatherTags === "string") {
    req.body.weatherTags = req.body.weatherTags.split(",").map((t) => t.trim());
  }

  const updated = await Product.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  ).populate("category", "name slug icon");

  res.json({
    success: true,
    message: "Cập nhật sản phẩm thành công",
    product: updated,
  });
});

// ─────────────────────────────────────────────────────────────
// @desc    Xóa sản phẩm (soft delete — ẩn đi, không xóa hẳn)
// @route   DELETE /api/products/:id
// @access  Admin
// ─────────────────────────────────────────────────────────────
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Không tìm thấy sản phẩm");
  }

  product.isActive = false;
  await product.save();

  res.json({
    success: true,
    message: "Đã ẩn sản phẩm thành công",
  });
});

module.exports = {
  getProducts,
  getProductById,
  getProductsByWeather,
  createProduct,
  updateProduct,
  deleteProduct,
};
