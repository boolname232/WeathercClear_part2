/**
 * Seeder — Tạo dữ liệu mẫu cho database
 * Chạy: node utils/seeder.js
 * Xóa:  node utils/seeder.js --destroy
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product  = require("../models/Product");
const User     = require("../models/User");

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ MongoDB connected for seeding");
};

// ─── Seed Data ───────────────────────────────────────────────
const categories = [
  { name: "Đồ mưa",      icon: "☂️", description: "Ô, áo mưa, giày chống nước..." },
  { name: "Nắng nóng",   icon: "☀️", description: "Kem chống nắng, kính mát, mũ..." },
  { name: "Mùa lạnh",    icon: "🧊", description: "Áo khoác, khăn, găng tay..." },
  { name: "Thường ngày", icon: "🌀", description: "Sản phẩm dùng mọi thời tiết" },
];

const getProducts = (catIds) => [
  // ─── Đồ mưa ───
  {
    name: "Ô tự động chống tia UV cao cấp",
    description: "Ô tự động 2 chiều, chống tia UV 99%, khung hợp kim nhẹ, đường kính 105cm",
    price: 185000, salePrice: 149000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "sunny"],
    images: ["/uploads/sample-umbrella.jpg"],
    stock: 42, sold: 128,
    brand: "Xiaomi",
    specifications: "Đường kính 105cm, 8 nan thép, vải Pongee 210T phủ UPF50+",
    originAddress: "Hải Phòng, Việt Nam"
  },
  {
    name: "Áo mưa siêu nhẹ tiện lợi",
    description: "Áo mưa 1 đầu, chất liệu PEVA không thấm nước, gấp gọn vừa túi",
    price: 95000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain"],
    images: ["/uploads/sample-raincoat.jpg"],
    stock: 80, sold: 245,
    brand: "Rando",
    specifications: "Chất liệu nhựa PEVA thân thiện môi trường, độ dày 0.15mm",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Giày chống thấm nước unisex",
    description: "Đế cao su chống trơn trượt, lớp ngoài chống thấm, thoáng khí",
    price: 450000, salePrice: 380000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "all"],
    images: ["/uploads/sample-shoes.jpg"],
    stock: 25, sold: 67,
    brand: "Biti's",
    specifications: "Công nghệ màng chống thấm Nano, đế cao su dẻo",
    originAddress: "Bình Dương, Việt Nam"
  },
  {
    name: "Túi chống nước điện thoại cao cấp",
    description: "Túi chống nước bảo vệ điện thoại dưới mưa, có khóa zip kín, cảm ứng mượt mà",
    price: 45000, salePrice: 35000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain"],
    images: ["/uploads/sample-phone-pouch.png"],
    stock: 150, sold: 312,
    brand: "Baseus",
    specifications: "Chất liệu TPU chịu lực, chống nước chuẩn IPX8",
    originAddress: "Nhập khẩu Trung Quốc"
  },
  {
    name: "Trà gừng sấy khô giữ ấm",
    description: "Hộp 20 túi trà gừng nguyên chất, giúp làm ấm cơ thể nhanh chóng khi đi mưa về",
    price: 65000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "cold"],
    images: ["/uploads/sample-ginger-tea.png"],
    stock: 90, sold: 88,
    brand: "Cozy",
    specifications: "100% gừng già sấy khô tự nhiên, dạng túi lọc tiện lợi",
    originAddress: "Thái Nguyên, Việt Nam"
  },
  // ─── Nắng nóng ───
  {
    name: "Kem chống nắng SPF 50+ PA++++",
    description: "Kem chống nắng vật lý, không nhờn, phù hợp da nhạy cảm, 50ml",
    price: 220000, salePrice: 185000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-sunscreen.jpg"],
    stock: 60, sold: 312,
    brand: "Anessa",
    specifications: "Dung tích 50ml, dạng sữa mỏng nhẹ, chống trôi nước 80 phút",
    originAddress: "Nhập khẩu Nhật Bản"
  },
  {
    name: "Kính mát phân cực chống UV400",
    description: "Tròng kính phân cực chống lóa, gọng nhựa nhẹ, bảo vệ mắt toàn diện",
    price: 275000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-sunglasses.jpg"],
    stock: 35, sold: 89,
    brand: "Xiaomi Turok Steinhardt",
    specifications: "Tròng kính phân cực chống lóa, chống tia UV400 cực tốt",
    originAddress: "Nhập khẩu Trung Quốc"
  },
  {
    name: "Mũ vải bucket chống nắng UPF 50",
    description: "Chất liệu vải dù thoáng, vành rộng 7cm che khuất toàn bộ gương mặt",
    price: 120000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny", "all"],
    images: ["/uploads/sample-hat.jpg"],
    stock: 55, sold: 176,
    brand: "Decathlon",
    specifications: "Chất liệu Polyester chống nắng đạt chuẩn UPF 50+",
    originAddress: "Nhập khẩu Pháp"
  },
  {
    name: "Áo khoác chống nắng UPF 50+",
    description: "Áo khoác chất liệu thun lạnh ngăn tia UV, che kín tay và trán, thoáng mát mùa hè",
    price: 290000, salePrice: 249000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-sun-jacket.png"],
    stock: 70, sold: 112,
    brand: "Uniqlo",
    specifications: "Công nghệ dệt Airism thun lạnh, chống tia cực tím UPF 50+",
    originAddress: "Nhà máy Bình Dương"
  },
  {
    name: "Xịt khoáng cấp ẩm hạ nhiệt",
    description: "Chai xịt khoáng lô hội thiên nhiên 150ml cấp ẩm tức thì và hạ nhiệt độ da khi đi ngoài nắng",
    price: 150000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-cooling-spray.png"],
    stock: 120, sold: 56,
    brand: "Vichy",
    specifications: "Dung tích 150ml, khoáng chất thiên nhiên dịu mát da tức thì",
    originAddress: "Nhập khẩu Pháp"
  },
  // ─── Mùa lạnh ───
  {
    name: "Áo khoác gió mỏng nhẹ windbreaker",
    description: "Chất liệu polyester chống gió, có túi kéo khóa, màu sắc trẻ trung",
    price: 320000, salePrice: 270000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold", "windy"],
    images: ["/uploads/sample-jacket.jpg"],
    stock: 30, sold: 94,
    brand: "The North Face",
    specifications: "Chất liệu vải dù Gore-Tex chống gió và chống mưa phùn",
    originAddress: "Hải Dương, Việt Nam"
  },
  {
    name: "Khăn quàng cổ len cashmere",
    description: "Len cashmere 80%, mềm mại, giữ ấm tốt, kích thước 180×30cm",
    price: 180000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-scarf.jpg"],
    stock: 40, sold: 53,
    brand: "Canifa",
    specifications: "Kích thước 180x30cm, chất liệu len Cashmere mềm mại không ngứa",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Áo giữ nhiệt Ultra Warm",
    description: "Áo thun giữ nhiệt công nghệ Heattech co giãn 4 chiều, ôm sát cơ thể, siêu ấm áp",
    price: 250000, salePrice: 199000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-thermal-shirt.png"],
    stock: 80, sold: 145,
    brand: "Uniqlo",
    specifications: "Công nghệ giữ nhiệt sinh học Heattech Nhật Bản, co giãn 4 chiều",
    originAddress: "Nhập khẩu Việt Nam"
  },
  {
    name: "Mũ len dệt kim Beanie",
    description: "Mũ len dệt kim dày dặn giữ ấm tai và đầu hiệu quả trong những ngày trời lạnh buốt",
    price: 85000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-beanie.png"],
    stock: 100, sold: 62,
    brand: "Adidas",
    specifications: "Chất len dệt acrylic 2 lớp dày dặn co giãn thoải mái",
    originAddress: "Nhập khẩu Việt Nam"
  },
  // ─── Thường ngày ───
  {
    name: "Balo chống nước laptop 15.6 inch",
    description: "Ngăn laptop riêng biệt, chất liệu polyester chống nước, cổng sạc USB",
    price: 380000, salePrice: 320000,
    category: catIds["Thường ngày"],
    weatherTags: ["all"],
    images: ["/uploads/sample-backpack.jpg"],
    stock: 20, sold: 143,
    brand: "Coolbell",
    specifications: "Kích thước 45x30x15cm, ngăn laptop chống sốc dày dặn 15.6 inch",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Bình nước giữ nhiệt 500ml",
    description: "Thép không gỉ 304, giữ nóng 12h, giữ lạnh 24h, nắp chống rò rỉ",
    price: 250000,
    category: catIds["Thường ngày"],
    weatherTags: ["all", "sunny"],
    images: ["/uploads/sample-bottle.jpg"],
    stock: 75, sold: 287,
    brand: "Lock&Lock",
    specifications: "Dung tích 500ml, thép không gỉ 304, có lọc trà tháo rời",
    originAddress: "Nhà máy Đồng Nai"
  },
  {
    name: "Khẩu trang ôm sát lọc bụi mịn",
    description: "Khẩu trang ôm sát khuôn mặt cản bụi mịn và gió lớn thổi trực diện, 3 lớp kháng khuẩn",
    price: 35000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "all"],
    images: ["/uploads/sample-dust-mask.png"],
    stock: 200, sold: 412,
    brand: "3M",
    specifications: "Chuẩn lọc bụi N95 chuyên dụng cản hạt bụi PM2.5 siêu nhỏ",
    originAddress: "Hải Phòng, Việt Nam"
  },
  // ─── Đồ mưa (Thêm) ───
  {
    name: "Ủng đi mưa silicone chống trượt",
    description: "Vỏ bọc giày silicone siêu co giãn, đế nhám chống trơn trượt, bảo vệ đôi giày yêu thích khỏi bùn đất",
    price: 45000, salePrice: 35000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain"],
    images: ["/uploads/sample-shoe-covers.png"],
    stock: 120, sold: 212,
    brand: "Rando",
    specifications: "Chất liệu cao su silicone dẻo siêu dai dễ chùi rửa gấp gọn",
    originAddress: "Hồ Chí Minh, Việt Nam"
  },
  {
    name: "Xịt nano chống thấm nước cho giày",
    description: "Bình xịt nano 150ml tạo lớp màng bảo vệ chống thấm nước và bụi bẩn cho giày vải, giày da",
    price: 125000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "all"],
    images: ["/uploads/sample-cooling-spray.png"],
    stock: 85, sold: 94,
    brand: "Eyre",
    specifications: "Dung dịch phủ nano mỏng cản nước mưa thấm trực tiếp vào sợi vải",
    originAddress: "Nhập khẩu Nhật Bản"
  },
  {
    name: "Ba lô chống nước du lịch gấp gọn",
    description: "Ba lô vải dù siêu nhẹ chống thấm nước, dung tích 20L, có thể gấp gọn lại bằng bàn tay",
    price: 195000, salePrice: 159000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "all"],
    images: ["/uploads/sample-backpack.jpg"],
    stock: 60, sold: 45,
    brand: "Decathlon",
    specifications: "Vải Polyester trượt nước tốt, dung tích 20 lít cực kỳ nhẹ",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Hộp khăn giấy ướt lau kính đa năng",
    description: "Hộp 100 miếng lau kính chống bám hơi nước, loại bỏ giọt mưa bám trên kính mắt và kính mũ bảo hiểm",
    price: 30000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "windy"],
    images: ["/uploads/sample-sunscreen.jpg"],
    stock: 220, sold: 180,
    brand: "3M",
    specifications: "Công thức lau kính chứa cồn nhẹ làm sạch và khô nhanh tức thì",
    originAddress: "Hồ Chí Minh, Việt Nam"
  },
  // ─── Nắng nóng (Thêm) ───
  {
    name: "Khăn trùm đầu chống nắng đa năng Ninja",
    description: "Khăn trùm đầu chất liệu thun lạnh thoáng khí, ngăn tia cực tím che chắn toàn bộ vùng cổ và mặt",
    price: 55000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-hat.jpg"],
    stock: 140, sold: 260,
    brand: "Decathlon",
    specifications: "Thun polyester co giãn 4 chiều, thiết kế ôm mặt thoáng mát",
    originAddress: "Nhà máy Đà Nẵng"
  },
  {
    name: "Quạt mini cầm tay tích điện",
    description: "Quạt cầm tay cổng sạc USB, 3 tốc độ gió, pin dung lượng 2000mAh thổi mát liên tục 6 tiếng",
    price: 150000, salePrice: 125000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-mini-fan.png"],
    stock: 95, sold: 167,
    brand: "Xiaomi",
    specifications: "Tốc độ vòng quay 4000 RPM, cổng sạc Type-C, pin lithium 2000mAh",
    originAddress: "Nhập khẩu Trung Quốc"
  },
  {
    name: "Kính râm thể thao ôm sát mặt",
    description: "Kính mát thể thao chống tia UV bảo vệ mắt khi đạp xe, chạy bộ ngoài trời nắng gắt",
    price: 180000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny", "windy"],
    images: ["/uploads/sample-sunglasses.jpg"],
    stock: 45, sold: 83,
    brand: "Oakley",
    specifications: "Gọng nhựa chịu lực TR90 siêu dẻo bền bỉ tròng chống UV400",
    originAddress: "Nhập khẩu Mỹ"
  },
  {
    name: "Viên sủi điện giải bù nước Oresol",
    description: "Tuýp 10 viên sủi bù nước và khoáng chất nhanh chóng khi vận động ra nhiều mồ hôi dưới nắng hè",
    price: 48000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-sunscreen.jpg"],
    stock: 300, sold: 512,
    brand: "Plusssz",
    specifications: "Tuýp 10 viên sủi hương cam bù muối điện giải tức thì",
    originAddress: "Bình Dương, Việt Nam"
  },
  {
    name: "Gel nhả nắng lô hội phục hồi da",
    description: "Gel lô hội hữu cơ 300g làm dịu vết cháy nắng, hạ nhiệt tức thì và phục hồi da khô ráp",
    price: 120000, salePrice: 99000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["/uploads/sample-sunscreen.jpg"],
    stock: 110, sold: 129,
    brand: "Nature Republic",
    specifications: "Hũ 300g chứa 92% tinh chất nha đam tự nhiên dịu lành",
    originAddress: "Nhập khẩu Hàn Quốc"
  },
  // ─── Mùa lạnh (Thêm) ───
  {
    name: "Găng tay len lót nỉ cảm ứng",
    description: "Găng tay len dày dặn lót nỉ ấm áp, đầu ngón tay thêu chỉ dẫn điện hỗ trợ dùng cảm ứng điện thoại",
    price: 75000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-touch-gloves.png"],
    stock: 150, sold: 234,
    brand: "Xiaomi",
    specifications: "Đầu ngón tay phủ sợi bạc dẫn điện hỗ trợ chạm màn hình",
    originAddress: "Nhập khẩu Trung Quốc"
  },
  {
    name: "Miếng dán giữ nhiệt cơ thể",
    description: "Hộp 10 miếng dán giữ nhiệt sinh nhiệt tự nhiên kéo dài 12 tiếng, dán lên quần áo giữ ấm lưng bụng",
    price: 60000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-sunscreen.jpg"],
    stock: 250, sold: 412,
    brand: "Kao",
    specifications: "Hộp 10 miếng dán sinh nhiệt bằng phản ứng oxy hóa bột sắt nhẹ nhàng",
    originAddress: "Nhập khẩu Nhật Bản"
  },
  {
    name: "Bình giữ nhiệt thông minh hiển thị LED",
    description: "Bình giữ nhiệt tích hợp màn hình LED hiển thị nhiệt độ nước, dung tích 450ml, ruột inox 316",
    price: 450000, salePrice: 385000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold", "all"],
    images: ["/uploads/sample-bottle.jpg"],
    stock: 50, sold: 76,
    brand: "Lock&Lock",
    specifications: "Dung tích 450ml, nắp cảm ứng LED hiển thị nhiệt độ chính xác",
    originAddress: "Nhà máy Đồng Nai"
  },
  {
    name: "Tất len lông cừu cổ cao",
    description: "Combo 3 đôi tất len lông cừu cổ cao siêu dày, co giãn êm ái, giữ nhiệt chân cực tốt",
    price: 90000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-wool-socks.png"],
    stock: 180, sold: 124,
    brand: "Canifa",
    specifications: "Combo 3 đôi thun len dày cổ cao co giãn dẻo dai",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Trà hoa cúc mật ong thảo mộc",
    description: "Trà túi lọc thảo mộc kết hợp hoa cúc và mật ong khô, vị ngọt thanh thanh giúp giữ ấm cơ thể ngày lạnh",
    price: 115000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["/uploads/sample-ginger-tea.png"],
    stock: 80, sold: 45,
    brand: "Lipton",
    specifications: "Trà túi lọc hoa cúc kết hợp mật ong sấy khô thơm ngọt dịu",
    originAddress: "Hà Nội, Việt Nam"
  },
  // ─── Thường ngày & Gió (Thêm) ───
  {
    name: "Khẩu trang vải kháng khuẩn 3 lớp",
    description: "Khẩu trang vải kháng bụi và giọt bắn, có thể tái sử dụng 30 lần, dây đeo thoải mái",
    price: 25000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "all"],
    images: ["/uploads/sample-dust-mask.png"],
    stock: 350, sold: 289,
    brand: "Dệt kim Đông Xuân",
    specifications: "Chất liệu cotton dệt kháng khuẩn cao cấp 3 lớp co giãn",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Nước nhỏ mắt dưỡng ẩm muối sinh lý",
    description: "Lọ nước nhỏ mắt nhân tạo cấp ẩm tức thì, làm sạch bụi bẩn và giảm khô mắt khi ra ngoài trời gió lớn",
    price: 50000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "all"],
    images: ["/uploads/sample-cooling-spray.png"],
    stock: 160, sold: 98,
    brand: "Rohto",
    specifications: "Dung tích 12ml chứa vitamin B6 và E mát lạnh giảm khô mắt mỏi",
    originAddress: "Nhập khẩu Nhật Bản"
  },
  {
    name: "Áo khoác gió dù 2 lớp chống mưa nhẹ",
    description: "Áo gió vải dù trượt nước nhẹ, cản gió lạnh hiệu quả và che được mưa phùn lất phất",
    price: 350000, salePrice: 299000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["/uploads/sample-jacket.jpg"],
    stock: 65, sold: 110,
    brand: "The North Face",
    specifications: "Chất liệu polyester phủ màng chống gió trượt nước 2 lớp tiện lợi",
    originAddress: "Hải Dương, Việt Nam"
  },
  {
    name: "Dây buộc tóc lò xo trơn",
    description: "Set 5 dây cột tóc nhựa lò xo xoắn, cố định tóc đuôi ngựa gọn gàng khi ra trời gió lớn",
    price: 15000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy"],
    images: ["/uploads/sample-backpack.jpg"],
    stock: 400, sold: 512,
    brand: "OEM",
    specifications: "Chất liệu nhựa dẻo xoắn đàn hồi bền đẹp không đứt tóc",
    originAddress: "Hồ Chí Minh, Việt Nam"
  },
  {
    name: "Kem dưỡng ẩm chống nẻ Vaseline",
    description: "Sáp dưỡng ẩm ngăn ngừa da nứt nẻ, bong tróc do hanh khô hoặc gió lạnh, hũ 100ml",
    price: 80000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["/uploads/sample-sunscreen.jpg"],
    stock: 140, sold: 187,
    brand: "Unilever",
    specifications: "Hũ 100ml sáp dưỡng ẩm tinh khiết phục hồi nứt nẻ da",
    originAddress: "Nhập khẩu Mỹ"
  },
  {
    name: "Son dưỡng môi dừa hữu cơ",
    description: "Son dưỡng chiết xuất dầu dừa hữu cơ và sáp ong, chống thâm nứt môi khi trời lạnh khô",
    price: 45000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["/uploads/sample-lip-balm.png"],
    stock: 220, sold: 315,
    brand: "Cocoon",
    specifications: "Son dưỡng dầu dừa hữu cơ Bến Tre mềm môi căng mịn",
    originAddress: "Bến Tre, Việt Nam"
  },
  // ─── 25 sản phẩm mới bổ sung cho đa dạng (Đồ mưa, Nắng nóng, Mùa lạnh, Thường ngày) ───
  {
    name: "Ủng bọc giày đi mưa cổ cao khóa kéo chống ngập",
    description: "Ủng nhựa PVC dẻo dai chống thấm nước tuyệt đối, bảo vệ giày dép khỏi bùn đất và nước ngập sâu mùa mưa bão.",
    price: 85000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain"],
    images: ["https://images.unsplash.com/photo-1620138546344-7b2c08f5c646?w=500"],
    stock: 120, sold: 45,
    brand: "Gia Hưng",
    specifications: "Chất liệu nhựa PVC siêu nhẹ, khóa kéo chống thấm nước tiện lợi",
    originAddress: "Hải Phòng, Việt Nam"
  },
  {
    name: "Áo mưa bộ vải dù quân đội chống thấm siêu bền",
    description: "Bộ quần áo mưa làm từ chất liệu vải dù nhập khẩu siêu dai, chống thấm nước cực tốt, đường may ép keo chống thấm tuyệt đối.",
    price: 250000, salePrice: 199000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain"],
    images: ["https://images.unsplash.com/photo-1534643900521-1cc9d417701e?w=500"],
    stock: 95, sold: 152,
    brand: "Sơn Thủy",
    specifications: "Vải dù tráng PVC mật độ cao 0.22mm, có túi đựng và nón đi kèm",
    originAddress: "Hải Phòng, Việt Nam"
  },
  {
    name: "Ba lô dã ngoại chống thấm nước tuyệt đối 40L",
    description: "Balo du lịch chống nước dột, chất liệu PVC Tarpaulin 500D cao cấp, phù hợp leo núi, dã ngoại và đi phượt ngày mưa bão.",
    price: 550000, salePrice: 480000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "all"],
    images: ["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500"],
    stock: 40, sold: 18,
    brand: "Naturehike",
    specifications: "Dung tích 40L, chất liệu PVC chống thấm chuẩn IPX6, quai đeo đệm lưới thoáng khí",
    originAddress: "Nhập khẩu chính hãng"
  },
  {
    name: "Bình xịt phủ gương chiếu hậu chống bám nước mưa",
    description: "Chai xịt tạo lớp phủ kỵ nước nano giúp gương chiếu hậu và kính xe không bị bám nước khi trời mưa lớn, tăng tầm nhìn an toàn cho tài xế.",
    price: 110000, salePrice: 89000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain"],
    images: ["https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=500"],
    stock: 210, sold: 132,
    brand: "Soft99",
    specifications: "Dung tích 120ml, hiệu quả chống bám nước kéo dài 3 tháng",
    originAddress: "Nhập khẩu Nhật Bản"
  },
  {
    name: "Máy sấy giày khử mùi đa năng thông minh",
    description: "Thiết bị sấy giày đa năng sử dụng khí nóng tuần hoàn 360 độ kết hợp tia cực tím khử trùng, sấy khô giày ẩm ướt sau khi đi mưa cực nhanh.",
    price: 380000, salePrice: 320000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "cold"],
    images: ["https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500"],
    stock: 65, sold: 88,
    brand: "Deerma",
    specifications: "Công suất 225W, nhiệt độ sấy ổn định 55 độ C, hẹn giờ thông minh",
    originAddress: "Nhập khẩu Trung Quốc"
  },
  {
    name: "Ô gấp ngược thông minh cho người đi ô tô",
    description: "Thiết kế gấp ngược độc đáo giữ nước mưa bên trong không làm ướt sàn xe ô tô hay quần áo khi thu dù. Khung xương sợi thủy tinh siêu nhẹ chịu lực cực tốt.",
    price: 190000,
    category: catIds["Đồ mưa"],
    weatherTags: ["rain", "windy"],
    images: ["https://images.unsplash.com/photo-1527788263495-31a1ee583b55?w=500"],
    stock: 80, sold: 104,
    brand: "Lexus",
    specifications: "Đường kính mở dù 110cm, vải dù chống thấm 2 lớp ngăn UV 99%",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Kem chống nắng vật lý dạng thỏi tiện dụng",
    description: "Kem chống nắng dạng thỏi mỏng nhẹ, chỉ số SPF50+ PA++++ bảo vệ da toàn diện, kiểm soát bã nhờn, chống trôi nước hiệu quả suốt ngày nắng gắt.",
    price: 290000, salePrice: 240000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=500"],
    stock: 140, sold: 228,
    brand: "Innisfree",
    specifications: "Trọng lượng 22g, dạng sáp thỏi không gây bết rít hay bóng dầu",
    originAddress: "Nhập khẩu Hàn Quốc"
  },
  {
    name: "Áo điều hòa Nhật Bản gắn quạt làm mát mini",
    description: "Áo bảo hộ lao động tích hợp 2 quạt mini công suất cao bên sườn, chạy pin dự phòng làm mát cơ thể nhanh chóng khi làm việc ngoài trời nắng gắt.",
    price: 850000, salePrice: 699000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["https://images.unsplash.com/photo-1544441893-675973e31985?w=500"],
    stock: 35, sold: 47,
    brand: "Kenko",
    specifications: "Chất liệu vải kaki cotton bền bỉ, 2 quạt không chổi than 12V, pin 20000mAh",
    originAddress: "Nhập khẩu Nhật Bản"
  },
  {
    name: "Kính mát phi công gọng kim loại chống lóa polaroid",
    description: "Kính mát thời trang kiểu dáng phi công cổ điển, tròng kính phân cực cao cấp bảo vệ mắt tối đa khỏi tia cực tím UV400 và giảm lóa hiệu quả ngoài nắng.",
    price: 320000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500"],
    stock: 75, sold: 112,
    brand: "Ray-Ban",
    specifications: "Gọng hợp kim mạ vàng chống gỉ, tròng kính Polaroid chống trầy xước",
    originAddress: "Nhập khẩu Ý"
  },
  {
    name: "Mũ rộng vành che nắng phong cách Hàn Quốc",
    description: "Mũ cói rộng vành có dải nơ thắt điệu đà, chất liệu cói tự nhiên thoáng khí che mát cho toàn bộ mặt và vai khi đi biển, du lịch mùa hè nắng nóng.",
    price: 150000, salePrice: 125000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny", "all"],
    images: ["https://images.unsplash.com/photo-1572426315427-b6939540b980?w=500"],
    stock: 110, sold: 160,
    brand: "OEM",
    specifications: "Vành mũ rộng 12cm che chắn tối đa, gấp gọn dễ dàng không mất form",
    originAddress: "Quảng Ninh, Việt Nam"
  },
  {
    name: "Khăn lạnh thể thao làm mát tức thì",
    description: "Khăn thấm nước lạnh hạ nhiệt cơ thể nhanh chóng khi chạy bộ, tập gym hoặc làm việc ngoài trời nắng nóng, chất liệu thun lạnh siêu thấm hút mồ hôi.",
    price: 45000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny", "all"],
    images: ["https://images.unsplash.com/photo-1518622358385-8ea7d0794bf6?w=500"],
    stock: 300, sold: 412,
    brand: "CoolTowel",
    specifications: "Kích thước 30x90cm, chất liệu vải polyester cảm ứng lạnh cao cấp",
    originAddress: "Bình Dương, Việt Nam"
  },
  {
    name: "Gel nhả nắng nha đam làm dịu da cấp tốc",
    description: "Gel nha đam 98% chiết xuất từ thiên nhiên giúp cấp ẩm, làm mát tức thì cho làn da bị cháy nắng, khô ráp do tác động của ánh nắng mặt trời gắt.",
    price: 95000,
    category: catIds["Nắng nóng"],
    weatherTags: ["sunny"],
    images: ["https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500"],
    stock: 180, sold: 194,
    brand: "Nature Republic",
    specifications: "Dung tích 300ml dạng hộp tròn, chứa tinh chất nha đam hữu cơ thanh khiết",
    originAddress: "Nhập khẩu Hàn Quốc"
  },
  {
    name: "Áo phao lông vũ tự nhiên siêu ấm dáng ngắn",
    description: "Áo phao nhồi lông vũ tự nhiên 90% siêu nhẹ, cản gió lạnh và chống thấm nước nhẹ tốt, thích hợp mặc giữ ấm tối đa trong thời tiết đại hàn buốt giá.",
    price: 950000, salePrice: 790000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500"],
    stock: 25, sold: 34,
    brand: "Canifa",
    specifications: "Chất liệu vải ngoài Polyester trượt nước, lông vũ tự nhiên tiệt trùng siêu phồng",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Găng tay da cừu thật lót lông cừu nam",
    description: "Chất liệu da cừu thật 100% mềm mại, cản gió lạnh tốt, bên trong lót lông cừu dày dặn giữ ấm đôi tay hiệu quả khi di chuyển bằng xe máy trời đông.",
    price: 420000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold", "windy"],
    images: ["https://images.unsplash.com/photo-1516762689617-e1cffcef479d?w=500"],
    stock: 55, sold: 88,
    brand: "Levents",
    specifications: "Chất liệu da cừu tự nhiên nhập khẩu, hỗ trợ cảm ứng ngón trỏ và ngón cái",
    originAddress: "Hồ Chí Minh, Việt Nam"
  },
  {
    name: "Thảm đệm sưởi điện ấm lưng giường cá nhân",
    description: "Thảm sưởi điện thông minh kích thước 150x80cm, 3 mức nhiệt độ tùy chỉnh, chất liệu vải nhung nỉ mềm mịn ấm áp an toàn cho cả gia đình mùa đông lạnh.",
    price: 650000, salePrice: 550000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=500"],
    stock: 30, sold: 22,
    brand: "Kyungdong",
    specifications: "Công suất 120W, bộ điều khiển chống quá nhiệt tự động ngắt sau 8 tiếng",
    originAddress: "Nhập khẩu Hàn Quốc"
  },
  {
    name: "Bình chườm nước nóng sưởi ấm tay bọc nỉ nhung",
    description: "Bình chườm nóng làm từ cao su thiên nhiên cao cấp, bọc vải nỉ nhung hình thú dễ thương, giữ nhiệt ấm áp 4-6 tiếng giúp làm ấm tay chân trước khi đi ngủ.",
    price: 95000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["https://images.unsplash.com/photo-1541167760496-1628856ab772?w=500"],
    stock: 150, sold: 112,
    brand: "Fashy",
    specifications: "Dung tích 1000ml, cao su dày chịu nhiệt đến 100 độ C, nắp ren chống rò rỉ nước",
    originAddress: "Nhập khẩu Đức"
  },
  {
    name: "Bộ quần áo thun giữ nhiệt nam nữ siêu ấm áp",
    description: "Bộ quần áo giữ nhiệt ôm sát cơ thể làm từ chất thun cao cấp lót nỉ nhung siêu mềm ấm, co giãn 4 chiều mặc lót bên trong những ngày trời buốt tuyết rơi.",
    price: 280000, salePrice: 220000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold"],
    images: ["https://images.unsplash.com/photo-1618220179428-22790b461013?w=500"],
    stock: 90, sold: 145,
    brand: "Uniqlo",
    specifications: "Chất liệu Acrylic co giãn 4 chiều kết hợp sợi Rayon sinh nhiệt giữ ấm cơ thể",
    originAddress: "Nhập khẩu Việt Nam"
  },
  {
    name: "Khăn len ống quàng cổ dệt kim dày phong cách retro",
    description: "Thiết kế dạng khăn len ống tròn tiện dụng dễ mặc, len dệt sợi to dày dặn giữ ấm tai cổ chắn gió luồn qua khe áo cực kỳ hiệu quả mùa đông.",
    price: 115000,
    category: catIds["Mùa lạnh"],
    weatherTags: ["cold", "windy"],
    images: ["https://images.unsplash.com/photo-1520903928273-0f44b0a2fe64?w=500"],
    stock: 120, sold: 67,
    brand: "Canifa",
    specifications: "Chất liệu len Acrylic dệt kim bền màu không nhão, kích thước vòng ống 60cm",
    originAddress: "Hà Nội, Việt Nam"
  },
  {
    name: "Áo khoác gió dù cản gió chống bụi siêu nhẹ",
    description: "Áo gió dù 1 lớp cản gió lạnh, bụi mịn và mưa phùn nhẹ cực tốt, phù hợp cho dân phượt, leo núi hoặc chạy xe máy đường dài ngày lộng gió bão.",
    price: 180000, salePrice: 145000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["https://images.unsplash.com/photo-1483985988355-763728e1935b?w=500"],
    stock: 85, sold: 142,
    brand: "The North Face",
    specifications: "Vải Polyester tráng màng chống gió nhẹ, siêu bền gấp gọn vào túi rút kèm theo",
    originAddress: "Hải Dương, Việt Nam"
  },
  {
    name: "Kính bảo hộ đi xe máy ban đêm trong suốt chống bụi cát",
    description: "Kính nhựa Polycarbonate dẻo dai trong suốt chống vỡ, ngăn bụi bẩn, đất cát và gió giật mạnh bay vào mắt khi lưu thông trên đường giông gió bão bùng.",
    price: 50000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "all"],
    images: ["https://images.unsplash.com/photo-1582230890178-90cf41b32964?w=500"],
    stock: 250, sold: 340,
    brand: "King's",
    specifications: "Mắt kính chống xước chuẩn ANSI Z87.1, gọng ôm sát vùng mặt cản gió lùa",
    originAddress: "Nhập khẩu Malaysia"
  },
  {
    name: "Băng đô len ôm tai giữ ấm thu đông chạy bộ",
    description: "Băng đô len dệt kim đệm tai chắn gió lùa, bảo vệ vùng tai khỏi bị buốt khi tập thể dục ngoài trời lúc gió lạnh hanh khô thổi lớn tràn về.",
    price: 65000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=500"],
    stock: 140, sold: 58,
    brand: "Adidas",
    specifications: "Chất liệu nỉ co giãn kết hợp len dệt kim lót bông mịn giữ nhiệt tốt",
    originAddress: "Bình Dương, Việt Nam"
  },
  {
    name: "Son dưỡng môi sáp ong tự nhiên dưỡng ẩm",
    description: "Son dưỡng môi chiết xuất từ sáp ong rừng và tinh dầu dừa hữu cơ bảo vệ đôi môi mỏng manh khỏi nứt nẻ rớm máu do gió hanh mùa đông khô cằn giông bão.",
    price: 55000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=500"],
    stock: 320, sold: 412,
    brand: "Cocoon",
    specifications: "Thỏi 5g sáp dưỡng lành tính không hương liệu hóa học hay chì gây thâm môi",
    originAddress: "Bến Tre, Việt Nam"
  },
  {
    name: "Kem dưỡng ẩm da tay chiết xuất bơ hạt mỡ",
    description: "Tuýp kem dưỡng da tay 80g thấm nhanh cung cấp độ ẩm tức thì, giúp tay luôn mềm mịn, chống khô nứt nẻ rát đỏ do gió lạnh hanh khô ngoài trời giông bão.",
    price: 75000, salePrice: 59000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold"],
    images: ["https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=500"],
    stock: 160, sold: 204,
    brand: "L'Occitane",
    specifications: "Tuýp nhôm 80ml chứa 20% tinh chất bơ hạt mỡ hữu cơ xoa dịu đôi tay khô",
    originAddress: "Nhập khẩu Pháp"
  },
  {
    name: "Tinh dầu tràm gió nguyên chất chống cảm lạnh",
    description: "Tinh dầu tràm thiên nhiên 100% nguyên chất lọ 50ml, thích hợp pha nước tắm hoặc bôi gan bàn chân phòng tránh cảm lạnh cho bé khi trời chuyển gió mùa buốt giá.",
    price: 150000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "cold", "rain"],
    images: ["https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=500"],
    stock: 90, sold: 120,
    brand: "Viện Dược Liệu",
    specifications: "Chai thủy tinh tối màu 50ml chiết xuất chưng cất lá tràm tự nhiên",
    originAddress: "Thừa Thiên Huế, Việt Nam"
  },
  {
    name: "Khẩu trang kháng khuẩn N95 3D có van thở",
    description: "Khẩu trang lọc 99% bụi mịn PM2.5 thiết kế 3D ôm khít mặt có van xả khí thở thông minh, cản gió giật to mang theo nhiều bụi bẩn và ô nhiễm không khí lớn.",
    price: 35000,
    category: catIds["Thường ngày"],
    weatherTags: ["windy", "all"],
    images: ["https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500"],
    stock: 450, sold: 512,
    brand: "3M",
    specifications: "Chuẩn lọc N95 kháng khuẩn 4 lớp sợi tĩnh điện cao cấp có van xả mát",
    originAddress: "Nhập khẩu Mỹ"
  }
];

// ─── Import Data ─────────────────────────────────────────────
const importData = async () => {
  await connectDB();

  try {
    // Xóa data cũ
    await Category.deleteMany();
    await Product.deleteMany();

    // Tạo categories
    const createdCats = [];
    for (const cat of categories) {
      const c = new Category(cat);
      await c.save();
      createdCats.push(c);
    }
    console.log(`✅ Seeded ${createdCats.length} categories`);

    // Map tên → _id
    const catIds = {};
    createdCats.forEach((c) => { catIds[c.name] = c._id; });

    // Tạo products
    const products = getProducts(catIds);
    const createdProds = [];
    for (const prod of products) {
      const p = new Product(prod);
      await p.save();
      createdProds.push(p);
    }
    console.log(`✅ Seeded ${createdProds.length} products`);

    // Tạo admin account mẫu
    const adminExists = await User.findOne({ email: "admin@weatherclear.com" });
    if (!adminExists) {
      await User.create({
        name: "Admin WeatherClear",
        email: "admin@weatherclear.com",
        password: "admin123456",
        role: "admin",
      });
      console.log("✅ Admin account created: admin@weatherclear.com / admin123456");
    }

    console.log("\n🎉 Database seeded successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err);
    process.exit(1);
  }
};

// ─── Destroy Data ────────────────────────────────────────────
const destroyData = async () => {
  await connectDB();
  try {
    await Category.deleteMany();
    await Product.deleteMany();
    console.log("🗑️  All data destroyed");
    process.exit(0);
  } catch (err) {
    console.error("❌ Destroy error:", err);
    process.exit(1);
  }
};

// ─── Run ─────────────────────────────────────────────────────
if (process.argv[2] === "--destroy") {
  destroyData();
} else {
  importData();
}
