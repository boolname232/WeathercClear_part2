require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/WeatherClear";

const mockUsers = [
  {
    name: "Nguyễn Văn Minh",
    email: "nguyenvanminh@gmail.com",
    password: "password123",
    role: "user"
  },
  {
    name: "Trần Thị Hoa",
    email: "tranthihoa@gmail.com",
    password: "password123",
    role: "user"
  },
  {
    name: "Lê Minh Tuấn",
    email: "leminhtuan@gmail.com",
    password: "password123",
    role: "user"
  },
  {
    name: "Hoàng Yến",
    email: "hoangyen@gmail.com",
    password: "password123",
    role: "user"
  }
];

const mockPosts = [
  {
    email: "nguyenvanminh@gmail.com",
    content: "Chào mọi người! Hôm nay thời tiết Hà Nội oi bức quá, nhiệt độ ngoài trời chắc phải hơn 40 độ C rồi. Mình vừa sắm cái Ô tự động chống tia UV của Xiaomi trên shop này dùng thử, che mát rượi luôn nha. Khuyên nhiệt tình bạn nào hay phải di chuyển ngoài trời nên sắm một chiếc để bảo vệ sức khỏe!",
    type: "chat",
    status: "approved",
    color: "sunny"
  },
  {
    email: "tranthihoa@gmail.com",
    content: "Có ai ở Sài Gòn chiều nay bị dính mưa ngập không dợ? Mình đi làm về đoạn Nguyễn Hữu Cảnh ngập tới lườn xe, may mà mang sẵn đôi giày chống thấm mua tuần trước trên shop nên chân vẫn khô ráo. Thời tiết dạo này thất thường quá, mọi người đi ra ngoài nhớ mang theo áo mưa và túi chống nước điện thoại nhé.",
    type: "chat",
    status: "approved",
    color: "rain"
  },
  {
    email: "leminhtuan@gmail.com",
    content: "Thời tiết miền Bắc mấy ngày này hanh khô khó chịu ghê, da dẻ nứt nẻ hết trơn. Sáng nay check app thấy chỉ số UV vẫn ở mức trung bình mà nắng thì hanh hao. Có sản phẩm kem dưỡng hay xịt khoáng nào trên shop phù hợp cho kiểu thời tiết này không mọi người ơi, tư vấn giúp mình với!",
    type: "chat",
    status: "approved",
    color: "default"
  },
  {
    email: "hoangyen@gmail.com",
    content: "Wow, hôm nay Sa Pa lạnh xuống 10 độ luôn rồi cả nhà ơi! Đã quá trời! Mình vừa nhận được cái áo phao lông vũ đặt mua hôm kia của shop, vải dày dặn ấm áp cực kỳ, tối nay mặc đi dạo hồ Sa Pa là chuẩn bài luôn. Đánh giá 5 sao cho shop giao hàng siêu nhanh nha!",
    type: "chat",
    status: "approved",
    color: "cold"
  }
];

async function seed() {
  try {
    console.log(`Connecting to database: ${MONGO_URI}`);
    await mongoose.connect(MONGO_URI);
    console.log("✅ Database connected successfully");

    const usersMap = {};

    // 1. Create or Find Mock Users
    for (const u of mockUsers) {
      let user = await User.findOne({ email: u.email });
      if (!user) {
        user = await User.create(u);
        console.log(`Created mock user: ${user.name} (${user.email})`);
      } else {
        console.log(`User already exists: ${user.name}`);
      }
      usersMap[u.email] = user;
    }

    // 2. Clear previous seeded mock chat posts to avoid spam
    const existingCount = await Post.countDocuments({ type: "chat" });
    if (existingCount > 0) {
      await Post.deleteMany({ type: "chat" });
      console.log(`🗑️ Cleared ${existingCount} old chat posts.`);
    }

    // 3. Create Posts
    for (const p of mockPosts) {
      const author = usersMap[p.email];
      if (!author) continue;

      const postData = {
        content: p.content,
        type: p.type,
        status: p.status,
        color: p.color,
        author: author._id,
        authorName: author.name
      };

      const post = await Post.create(postData);
      console.log(`✅ Created chat post by ${post.authorName}: "${post.content.substring(0, 40)}..."`);
    }

    console.log("🎉 Successfully seeded community chat posts!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
}

seed();
