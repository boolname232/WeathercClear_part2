require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");

const imagesToCopy = [
  {
    src: "C:\\Users\\OS\\.gemini\\antigravity\\brain\\fd8e6e01-300a-4167-99a0-ab7a73eb5114\\hanoi_heatwave_1782115162024.png",
    dest: "hanoi_heatwave.png"
  },
  {
    src: "C:\\Users\\OS\\.gemini\\antigravity\\brain\\fd8e6e01-300a-4167-99a0-ab7a73eb5114\\saigon_flooding_1782115204878.png",
    dest: "saigon_flooding.png"
  },
  {
    src: "C:\\Users\\OS\\.gemini\\antigravity\\brain\\fd8e6e01-300a-4167-99a0-ab7a73eb5114\\newyork_blizzard_1782115372746.png",
    dest: "newyork_blizzard.png"
  },
  {
    src: "C:\\Users\\OS\\.gemini\\antigravity\\brain\\fd8e6e01-300a-4167-99a0-ab7a73eb5114\\arctic_aurora_1782115384390.png",
    dest: "arctic_aurora.png"
  },
  {
    src: "C:\\Users\\OS\\.gemini\\antigravity\\brain\\fd8e6e01-300a-4167-99a0-ab7a73eb5114\\moon_weather_1782115403021.png",
    dest: "moon_weather.png"
  },
  {
    src: "C:\\Users\\OS\\.gemini\\antigravity\\brain\\fd8e6e01-300a-4167-99a0-ab7a73eb5114\\sahara_duststorm_1782115457267.png",
    dest: "sahara_duststorm.png"
  }
];

const postsToCreate = [
  {
    title: "Nắng nóng kỷ lục tại Hà Nội: Nhiệt độ chạm ngưỡng 42 độ C, hiệu ứng đô thị dâng cao",
    summary: "Đợt nắng nóng gay gắt diện rộng đang càn quét khu vực Bắc Bộ, trong đó Hà Nội ghi nhận mức nhiệt độ ngoài trời kỷ lục, gây ảnh hưởng lớn đến đời sống người dân.",
    content: "Hôm nay, trung tâm Hà Nội ghi nhận mức nhiệt độ cao nhất từ đầu năm tới giờ. Hiệu ứng đảo nhiệt đô thị khiến nhiệt độ cảm nhận thực tế trên đường nhựa có lúc lên tới gần 50 độ C. Người dân được khuyến cáo hạn chế ra đường từ 11h đến 16h và sử dụng các sản phẩm chống nắng chuyên dụng để bảo vệ sức khỏe. Các bệnh viện cũng ghi nhận số ca cấp cứu do sốc nhiệt tăng nhanh.",
    image: "/uploads/hanoi_heatwave.png",
    type: "news",
    status: "approved"
  },
  {
    title: "TP. Hồ Chí Minh đón đợt mưa lớn kèm triều cường: Nhiều tuyến phố ngập sâu trong nước",
    summary: "Cơn mưa lớn kéo dài kết hợp triều cường đạt đỉnh khiến hàng loạt tuyến đường huyết mạch tại TP.HCM ngập nặng, giao thông tê liệt hoàn toàn trong giờ cao điểm.",
    content: "Cơn mưa lớn đổ xuống TP.HCM chiều tối qua đã biến nhiều con đường thành sông. Các khu vực ngập nặng nhất gồm quận Bình Thạnh, Quận 7 và Thủ Đức. Nhiều phương tiện bị chết máy hàng loạt, người dân phải lội nước ngập nửa người để về nhà. Dự báo đợt triều cường kết hợp mưa lớn sẽ còn tiếp diễn trong vài ngày tới, người dân cần chú ý lộ trình di chuyển thích hợp và chuẩn bị sẵn ủng đi mưa cùng túi chống nước cho điện thoại.",
    image: "/uploads/saigon_flooding.png",
    type: "news",
    status: "approved"
  },
  {
    title: "Bão tuyết lịch sử càn quét New York: Thành phố ngập trong sắc trắng, giao thông hàng không tê liệt",
    summary: "Trận bão tuyết cực mạnh đổ bộ vào bờ Đông nước Mỹ khiến New York rơi vào tình trạng khẩn cấp, tuyết phủ dày tới 50cm và hàng ngàn chuyến bay bị hủy bỏ.",
    content: "Cơ quan Khí tượng Quốc gia Mỹ đã phát đi cảnh báo đỏ về đợt bão tuyết quét qua New York. Toàn bộ các trường học phải đóng cửa, người dân được yêu cầu ở trong nhà. Central Park ngập trong tuyết trắng xóa. Nhiệt độ giảm sâu xuống dưới -15 độ C kèm theo gió giật mạnh gây khó khăn cho công tác dọn tuyết. Các chuyên gia khuyến cáo người dân cần chuẩn bị đầy đủ trang phục giữ nhiệt dày, khăn len, găng tay da cừu để bảo vệ cơ thể nếu bắt buộc phải ra ngoài.",
    image: "/uploads/newyork_blizzard.png",
    type: "news",
    status: "approved"
  },
  {
    title: "Kỳ diệu hiện tượng Cực quang nhảy múa trên bầu trời Bắc Cực những ngày đông giá",
    summary: "Thời tiết quang đãng cùng hoạt động mạnh mẽ của bão mặt trời đã tạo nên màn trình diễn ánh sáng cực quang xanh lục tuyệt đẹp tại vùng vòng cực Bắc.",
    content: "Những du khách và nhà khoa học tại vùng Bắc Cực vừa có cơ hội chiêm ngưỡng dải cực quang (Aurora Borealis) rực rỡ sắc màu. Những dải ánh sáng xanh lá, tím lấp lánh nhảy múa trên bầu trời đêm lạnh giá -30 độ C. Đây là thời điểm lý tưởng nhất trong năm để quan sát cực quang do thời tiết hanh khô và ít mây. Để có một chuyến săn cực quang thành công, việc trang bị quần áo phao lông vũ siêu ấm và túi ngủ sưởi ấm là vô cùng quan trọng.",
    image: "/uploads/arctic_aurora.png",
    type: "news",
    status: "approved"
  },
  {
    title: "Thời tiết khắc nghiệt trên Mặt Trăng: Đêm dài buốt giá xuống tới âm 130 độ C thử thách các robot thám hiểm",
    summary: "Không có khí quyển điều hòa, Mặt Trăng trải qua những đợt biến động nhiệt độ vô cùng cực đoan từ ngày nóng thiêu đốt đến đêm lạnh thấu xương.",
    content: "Các trạm đổ bộ và xe tự hành trên Mặt Trăng đang phải bước vào giai đoạn ngủ đông để sống sót qua đêm trăng kéo dài 14 ngày Trái Đất. Trong thời gian này, nhiệt độ bề mặt giảm xuống mức kỷ lục -130 độ C, thậm chí ở các hố sâu vùng cực có thể xuống tới -240 độ C. Các thiết bị phải sử dụng lò sưởi phóng xạ hạt nhân để tránh bị đóng băng linh kiện. Ngược lại, vào ban ngày nhiệt độ có thể vọt lên tới 120 độ C do không có tầng khí quyển cản bớt bức xạ mặt trời.",
    image: "/uploads/moon_weather.png",
    type: "news",
    status: "approved"
  },
  {
    title: "Siêu bão cát Sahara nuốt chửng các ốc đảo: Bụi đỏ bay qua Đại Tây Dương sang tận Nam Mỹ",
    summary: "Cơn bão cát khổng lồ với sức gió mạnh cấp 10 đã cuốn hàng triệu tấn bụi mịn từ sa mạc Sahara bay cao hàng ngàn mét, bao trùm một vùng rộng lớn.",
    content: "Vệ tinh khí tượng ghi nhận một dải bụi cát khổng lồ xuất phát từ sa mạc Sahara đang di chuyển băng qua Đại Tây Dương. Tại khu vực Bắc Phi, bão cát khiến tầm nhìn xa giảm xuống dưới 5 mét, bầu trời chuyển sang màu đỏ cam kỳ dị. Hiện tượng này không chỉ ảnh hưởng đến đời sống của người dân địa phương mà còn mang chất dinh dưỡng đến rừng mưa Amazon ở cách đó nửa bán cầu. Người dân tại vùng ảnh hưởng được khuyến cáo sử dụng kính bảo hộ đi xe máy và khẩu trang N95 để bảo vệ đường hô hấp.",
    image: "/uploads/sahara_duststorm.png",
    type: "news",
    status: "approved"
  }
];

const run = async () => {
  try {
    // 1. Copy images to backend uploads
    const uploadsDir = path.join(__dirname, "..", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    for (const img of imagesToCopy) {
      if (fs.existsSync(img.src)) {
        const destPath = path.join(uploadsDir, img.dest);
        fs.copyFileSync(img.src, destPath);
        console.log(`✅ Copied image: ${img.dest}`);
      } else {
        console.warn(`⚠️ Source image not found: ${img.src}`);
      }
    }

    // 2. Connect DB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB");

    // 3. Find admin user
    const admin = await User.findOne({ email: "admin@weatherclear.com" });
    if (!admin) {
      console.error("❌ Admin user not found! Please seed users first.");
      process.exit(1);
    }

    // 4. Create posts
    const createdPosts = [];
    for (const postData of postsToCreate) {
      const post = new Post({
        ...postData,
        author: admin._id,
        authorName: admin.name
      });
      await post.save();
      createdPosts.push(post);
      console.log(`✅ Created news post: "${post.title}"`);
    }

    console.log(`\n🎉 Success! Created ${createdPosts.length} news posts.`);
    process.exit(0);
  } catch (err) {
    console.error("❌ Error running script:", err);
    process.exit(1);
  }
};

run();
