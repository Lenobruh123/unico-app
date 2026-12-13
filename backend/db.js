import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = path.join(__dirname, 'unico-data.json');
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').trim();
const SUPABASE_KEY = String(
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_KEY || ''
).trim();
const SUPABASE_TABLE = String(process.env.SUPABASE_STATE_TABLE || 'unico_state').trim() || 'unico_state';
const SUPABASE_ROW_ID = String(process.env.SUPABASE_STATE_ID || 'main').trim() || 'main';
export const SUPABASE_BUCKET = String(process.env.SUPABASE_STORAGE_BUCKET || 'unico-uploads').trim() || 'unico-uploads';

export const supabase = SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
  : null;

export function isSupabaseEnabled() {
  return Boolean(supabase);
}

export const UNVERIFIED_ORDER_LIMIT = 200000;
export const KNOSPAY_FEE_RATE = 0.02;

export const DEMO_USERS = [
  {
    id: 'u-demo-thpt',
    name: 'Nguyễn Minh Quân',
    role: 'Học sinh THPT',
    school: 'THPT Tùng Thiện',
    contact: 'minhquan.11a1@tungthien.edu.vn',
    verifiedMethod: 'card_and_face',
    verified: true,
    createdAt: '2026-12-01T08:00:00.000Z'
  },
  {
    id: 'u-demo-uni',
    name: 'Trần Đăng Khoa',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Bách Khoa Hà Nội',
    contact: 'khoa.td@hust.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-01T08:30:00.000Z'
  }
];

export const SEED_DATA = {
  users: [...DEMO_USERS],
  listings: [
    {
      "id": "prod-1",
      "title": "Máy sấy tóc mini dáng trụ xám rêu viền đồng kèm đầu sấy tạo kiểu",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 160000,
      "oldPrice": 320000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Parabol / KTX Bách Khoa",
      "condition": "Mới 95% - Gió mạnh ổn định",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 12,
      "stock": 2,
      "image": "/products/prod-01.jpg",
      "description": "Máy sấy tóc thiết kế gọn nhẹ màu xám rêu phối viền đồng, đi kèm đầu sấy dẹt tạo kiểu. Máy dùng giữ kỹ còn sạch đẹp, nhiệt ổn định, phù hợp dùng ở phòng trọ hoặc KTX.",
      "details": {
        "usageDuration": "Đã dùng 3 tháng",
        "warrantyNote": "Test máy trực tiếp tại cổng trường hoặc KTX"
      },
      "createdAt": "2026-12-12T08:00:00.000Z"
    },
    {
      "id": "prod-2",
      "title": "Bao đựng vợt cầu lông Li-Ning đen logo vàng có quai đeo chéo",
      "category": "Thể thao & CLB",
      "type": "2hand",
      "price": 80000,
      "oldPrice": 150000,
      "school": "THPT Tùng Thiện",
      "location": "Cổng trường THPT Tùng Thiện",
      "condition": "Mới 95% - Khóa kéo mượt",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": false,
      "sold": 8,
      "stock": 2,
      "image": "/products/prod-02.jpg",
      "description": "Bao đơn đựng vợt cầu lông Li-Ning vải dày màu đen in logo vàng, có dây đeo vai điều chỉnh độ dài. Form túi còn cứng cáp, không sờn rách, tiện mang đi học thể chất hoặc sinh hoạt CLB.",
      "details": {
        "usageDuration": "Đã dùng 1 học kỳ",
        "warrantyNote": "Kiểm tra khóa kéo và vải túi khi nhận"
      },
      "createdAt": "2026-12-12T08:30:00.000Z"
    },
    {
      "id": "prod-3",
      "title": "Ghế gấp mini 3 nan nhựa đỏ khung sắt sơn xám gọn nhẹ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 45000,
      "oldPrice": 90000,
      "school": "ĐHQG Hà Nội",
      "location": "KTX Mễ Trì / Xuân Thủy",
      "condition": "Còn 85% - Khung chắc chắn",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 15,
      "stock": 3,
      "image": "/products/prod-03.jpg",
      "description": "Ghế xếp mini mặt nhựa đỏ 3 nan có khe xách tay tiện lợi, chân sắt gấp phẳng cất gầm bàn hoặc góc phòng KTX. Khung sơn có xước nhẹ theo thời gian nhưng khớp gập và chân cao su còn rất chắc.",
      "details": {
        "usageDuration": "Đã dùng 1 năm",
        "warrantyNote": "Kiểm tra trực tiếp khi giao nhận tại KTX"
      },
      "createdAt": "2026-12-12T09:00:00.000Z"
    },
    {
      "id": "prod-4",
      "title": "Combo 2 tai nghe IEM COZOY & Shell kim loại kèm DAC USB-C NiceHCK",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 750000,
      "oldPrice": 1350000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Trần Đại Nghĩa / KTX Bách Khoa",
      "condition": "Mới 95% - Đủ 2 hộp EVA",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 4,
      "stock": 1,
      "image": "/products/prod-04.jpg",
      "description": "Trọn bộ nghe nhạc Hi-Res gồm tai nghe IEM COZOY xanh tím, tai nghe housing kim loại dây bện đồng, DAC giải mã USB-C NiceHCK và 2 hộp cứng chống sốc. Cắm trực tiếp điện thoại hoặc laptop học bài, nghe nhạc đều chi tiết.",
      "details": {
        "usageDuration": "Đã dùng 4 tháng",
        "warrantyNote": "Bao test cân âm 2 bên và cổng DAC 7 ngày qua KnosPay"
      },
      "createdAt": "2026-12-12T09:30:00.000Z"
    },
    {
      "id": "prod-5",
      "title": "Dây nâng cấp tai nghe IEM bện tím chuẩn 2-pin 0.78mm jack 3.5mm",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 120000,
      "oldPrice": 220000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Thư viện Tạ Quang Bửu / Cổng Parabol",
      "condition": "Mới 99% - Nguyên túi zip",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 9,
      "stock": 3,
      "image": "/products/prod-05.jpg",
      "description": "Cáp rời thay thế cho tai nghe IEM chuẩn 2-pin 0.78mm, jack 3.5mm mạ vàng còn nguyên nắp chụp bảo vệ, dây quấn velcro và túi zip kèm gói hút ẩm. Sợi bện mềm nhẹ, chống rối tốt, không ù nền.",
      "details": {
        "usageDuration": "Mới cắm test vài lần",
        "warrantyNote": "Mang tai nghe theo cắm thử trực tiếp thoải mái"
      },
      "createdAt": "2026-12-12T10:00:00.000Z"
    },
    {
      "id": "prod-6",
      "title": "Bộ tai nghe IEM COZOY dây bện đồng kèm DAC NiceHCK 32Bit/384kHz",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 550000,
      "oldPrice": 950000,
      "school": "ĐH FPT Hà Nội",
      "location": "Khu CNC Hòa Lạc / Giao nội thành",
      "condition": "Mới 96% - Bảo quản hút ẩm",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 6,
      "stock": 1,
      "image": "/products/prod-06.jpg",
      "description": "Bộ tai nghe IEM COZOY faceplate xanh tím phối dây bện đồng lõi dày, đi kèm DAC USB-C NiceHCK giải mã PCM 32Bit/384kHz và hộp khóa kéo chống sốc luôn để sẵn gói hút ẩm. Âm trường thoáng, bass gọn.",
      "details": {
        "usageDuration": "Đã dùng 3 tháng",
        "warrantyNote": "Hỗ trợ thanh toán giữ tiền KnosPay kiểm tra 3 ngày"
      },
      "createdAt": "2026-12-12T10:30:00.000Z"
    },
    {
      "id": "prod-7",
      "title": "Tai nghe IEM COZOY faceplate xanh tím phối sẵn cáp bện tím 2-pin",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 450000,
      "oldPrice": 780000,
      "school": "ĐHQG Hà Nội",
      "location": "Cầu Giấy / Thư viện ĐHQG",
      "condition": "Mới 96% - Tip trắng sạch",
      "sellerName": "Quang Huy",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 11,
      "stock": 2,
      "image": "/products/prod-07.jpg",
      "description": "Tai nghe in-ear monitor COZOY mặt vân xanh tím đồng bộ với dây bện tím 2-pin và bộ eartip silicone trắng êm tai. Cách âm thụ động tốt khi ngồi học ở thư viện hoặc quán cà phê, hợp nghe nhạc Pop, Indie, J-Pop.",
      "details": {
        "usageDuration": "Đã dùng 2 tháng",
        "warrantyNote": "Bao test chất âm và chân cắm 2-pin qua KnosPay"
      },
      "createdAt": "2026-12-12T11:00:00.000Z"
    },
    {
      "id": "prod-8",
      "title": "Cặp củ tai nghe IEM COZOY kèm khay mút bảo quản và dây rời 2-pin",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 420000,
      "oldPrice": 750000,
      "school": "THPT Chu Văn An",
      "location": "Cổng trường Thụy Khuê",
      "condition": "Mới 98% - Nguyên khay mút",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": false,
      "sold": 5,
      "stock": 1,
      "image": "/products/prod-08.jpg",
      "description": "Cặp housing COZOY xanh tím giữ nguyên trong khay mút định hình chống trầy, đi kèm sợi cáp bện tím 2-pin jack 3.5mm có nắp bảo vệ. Chân socket khít chắc, bề mặt bóng đẹp gần như mới khui hộp.",
      "details": {
        "usageDuration": "Ít sử dụng, cất hộp",
        "warrantyNote": "Kiểm tra ngoại hình và nghe thử trực tiếp khi nhận"
      },
      "createdAt": "2026-12-12T11:30:00.000Z"
    },
    {
      "id": "prod-9",
      "title": "Điện thoại Realme màu xanh dương máy phụ pin bền dùng học tập",
      "category": "Điện thoại & Phụ kiện",
      "type": "2hand",
      "price": 1100000,
      "oldPrice": 2150000,
      "school": "British University Vietnam (BUV)",
      "location": "Ecopark / Giao nội thành Hà Nội",
      "condition": "Mới 90% - Pin dùng cả ngày",
      "sellerName": "Khánh Linh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-09.jpg",
      "description": "Điện thoại Realme màu xanh dương cụm camera kép AI, chạy mượt các ứng dụng học tập, nghe gọi, Zalo, phát 4G làm máy phụ rất tiện. Mặt lưng đang dán vài sticker dễ thương, có thể bóc sạch trước khi bàn giao.",
      "details": {
        "usageDuration": "Đã dùng hơn 1 năm",
        "warrantyNote": "Khuyên dùng KnosPay, bao test full chức năng 7 ngày"
      },
      "createdAt": "2026-12-12T12:00:00.000Z"
    },
    {
      "id": "prod-10",
      "title": "Mô hình Gundam HG 1/144 Build Strike Full Package ráp thủ công hoàn thiện",
      "category": "Mô hình & DIY",
      "type": "diy",
      "price": 280000,
      "oldPrice": 420000,
      "school": "THPT Tùng Thiện",
      "location": "Cổng trường Tùng Thiện / Bọc xốp kỹ",
      "condition": "Ráp thủ công hoàn thiện",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 14,
      "stock": 2,
      "image": "/products/prod-10.jpg",
      "description": "Mô hình Gunpla Bandai HG 1/144 Build Strike Gundam Full Package đã bấm part, gọt ghẻ nhựa gọn gàng và lắp hoàn chỉnh kèm súng beam rifle, khiên cùng cánh Build Booster. Khớp chắc chắn, tạo dáng trưng góc học tập rất đẹp.",
      "details": {
        "leadTime": "Có sẵn mẫu như ảnh hoặc nhận ráp kit 2 ngày",
        "customizable": "Hỗ trợ kẻ line nhẹ và tạo dáng theo yêu cầu",
        "material": "Nhựa ABS/PS Bandai chính hãng"
      },
      "createdAt": "2026-12-12T12:30:00.000Z"
    },
    {
      "id": "prod-11",
      "title": "Kit mô hình Bandai MG 1/100 Wing Gundam Zero EW Ver.Ka chính hãng",
      "category": "Sở thích & Sưu tầm",
      "type": "2hand",
      "price": 1150000,
      "oldPrice": 1450000,
      "school": "THPT Việt Đức",
      "location": "Cổng trường Lý Thường Kiệt",
      "condition": "Hộp đẹp 98% - Đủ runner",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 7,
      "stock": 1,
      "image": "/products/prod-11.jpg",
      "description": "Kit mô hình Master Grade 1/100 XXXG-00W0 Wing Gundam Zero Endless Waltz bản Ver.Ka của Bandai Namco. Bàn học đã kín chỗ trưng bày nên nhượng lại giá tốt cho bạn nào mê dòng cánh thiên thần. Hộp vuông vắn, đầy đủ sách hướng dẫn và decal.",
      "details": {
        "usageDuration": "Sưu tầm cất kệ, chưa ráp",
        "warrantyNote": "Đồng kiểm đếm đủ bọc runner và sách hướng dẫn qua KnosPay"
      },
      "createdAt": "2026-12-12T13:00:00.000Z"
    },
    {
      "id": "prod-12",
      "title": "Điện thoại Samsung Galaxy màu vàng gold máy phụ nghe gọi phát Wi-Fi",
      "category": "Điện thoại & Phụ kiện",
      "type": "2hand",
      "price": 650000,
      "oldPrice": 1400000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Giải Phóng / KTX Bách Khoa",
      "condition": "Còn 86% - Kính màn lành",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 6,
      "stock": 1,
      "image": "/products/prod-12.jpg",
      "description": "Máy Samsung Galaxy màu vàng gold có phím Home vật lý dễ thao tác, mặt kính màn hình còn lành lặn không nứt vỡ. Thích hợp cho học sinh, sinh viên mua làm máy phụ lắp sim nghe gọi, nhận mã OTP hoặc phát điểm truy cập di động.",
      "details": {
        "usageDuration": "Máy cũ dùng kỹ",
        "warrantyNote": "Bao test cảm ứng, loa mic, sóng 4G tại chỗ hoặc qua KnosPay"
      },
      "createdAt": "2026-12-12T13:30:00.000Z"
    },
    {
      "id": "prod-13",
      "title": "Cuộn dây cáp điện vỏ trắng dài ~15m dùng nối ổ cắm phòng trọ KTX",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 75000,
      "oldPrice": 150000,
      "school": "ĐH Xây dựng Hà Nội",
      "location": "Cổng Giải Phóng / KTX ĐH Xây dựng",
      "condition": "Còn 85% - Lõi đồng dẫn điện tốt",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 2,
      "stock": 2,
      "image": "/products/prod-13.jpg",
      "description": "Cuộn dây điện mềm bọc nhựa PVC màu trắng dài khoảng 15 mét, thừa lại sau khi kéo ổ cắm cho phòng trọ. Vỏ ngoài có bám bụi nhẹ do cất kho nhưng không đứt gãy hay hở lõi, phù hợp cho sinh viên đi dây quạt, đèn bàn hoặc làm đồ án kỹ thuật.",
      "details": {
        "usageDuration": "Thừa sau khi lắp phòng trọ",
        "warrantyNote": "Kiểm tra lõi dây và độ dài trực tiếp khi nhận"
      },
      "createdAt": "2026-12-13T08:00:00.000Z"
    },
    {
      "id": "prod-14",
      "title": "Khung máy tời cơ khí chạy động cơ xăng kèm bộ nhông xích tải nặng",
      "category": "Kỹ thuật & Cơ khí",
      "type": "2hand",
      "price": 1850000,
      "oldPrice": 3500000,
      "school": "ĐH Công nghiệp Hà Nội",
      "location": "Cổng chính Nhổn / Khu xưởng thực hành",
      "condition": "Còn 80% - Đủ khung & nhông xích",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 1,
      "stock": 1,
      "image": "/products/prod-14.jpg",
      "description": "Bộ khung máy tời kéo dẫn động bằng động cơ xăng có sẵn bình nhiên liệu đỏ, cụm truyền động bánh răng và xích tải nặng sơn xanh. Phù hợp cho nhóm sinh viên ngành Cơ khí - Chế tạo máy mua về nghiên cứu, tháo linh kiện hoặc cải tạo làm đồ án tốt nghiệp.",
      "details": {
        "usageDuration": "Đã dùng làm đồ án xưởng",
        "warrantyNote": "Xem trực tiếp tại khu vực Nhổn, hỗ trợ giữ tiền KnosPay"
      },
      "createdAt": "2026-12-13T08:10:00.000Z"
    },
    {
      "id": "prod-15",
      "title": "Máy nén khí mini không dầu 2 đầu nén bình xanh kèm cuộn dây hơi",
      "category": "Kỹ thuật & Cơ khí",
      "type": "2hand",
      "price": 1250000,
      "oldPrice": 2200000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Trần Đại Nghĩa / Xưởng C5",
      "condition": "Còn 88% - Nén hơi khỏe, chạy êm",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-15.jpg",
      "description": "Máy nén khí không dầu dung tích nhỏ gọn 2 đầu nén, có 2 bánh xe đẩy tiện di chuyển, rơ-le tự ngắt áp suất và tặng kèm cuộn dây hơi dài. Rất tiện cho sinh viên kiến trúc, cơ khí hoặc hội chơi mô hình Gunpla dùng sơn airbrush, vệ sinh PC và bơm xe.",
      "details": {
        "usageDuration": "Đã dùng 6 tháng",
        "warrantyNote": "Cắm điện test áp suất và độ êm trực tiếp, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T08:20:00.000Z"
    },
    {
      "id": "prod-16",
      "title": "Xe tay ga Honda Lead màu vàng kem yên nâu có khung inox bảo vệ",
      "category": "Xe đi học & Phụ kiện",
      "type": "2hand",
      "price": 18500000,
      "oldPrice": 39000000,
      "school": "ĐH Kinh tế Quốc dân (NEU)",
      "location": "Cổng Trần Đại Nghĩa / Hai Bà Trưng",
      "condition": "Còn 90% - Máy êm, cốp siêu rộng",
      "sellerName": "Khánh Linh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 1,
      "stock": 1,
      "image": "/products/prod-16.jpg",
      "description": "Xe máy tay ga Honda Lead màu vàng kem sang trọng phối yên nâu, đã lắp sẵn khung inox chống xước quanh thân xe và thảm lót sàn. Cốp dưới yên cực rộng để vừa laptop, mũ bảo hiểm và áo mưa, máy nổ êm, tiết kiệm xăng, phù hợp sinh viên đi học hàng ngày.",
      "details": {
        "usageDuration": "Xe gia đình giữ kỹ",
        "warrantyNote": "Xem xe, chạy thử và kiểm tra giấy tờ trực tiếp tại trường"
      },
      "createdAt": "2026-12-13T08:30:00.000Z"
    },
    {
      "id": "prod-17",
      "title": "Xe máy số Detech 50cc màu đen nhám kèm baga giữa cho học sinh THPT",
      "category": "Xe đi học & Phụ kiện",
      "type": "2hand",
      "price": 7800000,
      "oldPrice": 14500000,
      "school": "THPT Tùng Thiện",
      "location": "Cổng trường THPT Tùng Thiện / Sơn Tây",
      "condition": "Còn 85% - Không cần bằng lái",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-17.jpg",
      "description": "Xe máy số 50cc hãng Detech màu đen nhám kiểu dáng gọn nhẹ, lắp sẵn baga giữa inox tiện treo balo, cặp sách. Dàn áo có vài vết xước nhẹ theo thời gian nhưng máy nổ giòn, đèn còi xi-nhan đầy đủ. Lên đại học đổi xe nên nhượng lại cho các bạn học sinh THPT.",
      "details": {
        "usageDuration": "Đã dùng 2 năm học THPT",
        "warrantyNote": "Hẹn xem xe và chạy thử tại cổng trường cùng phụ huynh"
      },
      "createdAt": "2026-12-13T08:40:00.000Z"
    },
    {
      "id": "prod-18",
      "title": "Quạt điều hòa hơi nước SEPAT công suất lớn kèm khay đá khô cho phòng trọ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 850000,
      "oldPrice": 1850000,
      "school": "ĐHQG Hà Nội",
      "location": "KTX Mỹ Đình / Cầu Giấy",
      "condition": "Còn 82% - Gió mát, bơm nước tốt",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 4,
      "stock": 1,
      "image": "/products/prod-18.jpg",
      "description": "Quạt hơi nước làm mát SEPAT thiết kế cửa gió lớn, điều khiển cơ bền bỉ với núm xoay tốc độ gió, nút đảo chiều và bơm làm mát riêng biệt, có bánh xe đẩy nhẹ nhàng. Vỏ ngoài hơi bám bụi sau mùa hè, lau rửa là sạch đẹp, rất mát cho phòng trọ 2-3 sinh viên.",
      "details": {
        "usageDuration": "Đã dùng 2 mùa hè",
        "warrantyNote": "Test quạt và bơm nước trực tiếp tại phòng trọ Mỹ Đình"
      },
      "createdAt": "2026-12-13T08:50:00.000Z"
    },
    {
      "id": "prod-19",
      "title": "Combo 5 gói mì Kokomi 90 Tôm Chua Cay sợi dai cứu đói cuối tháng",
      "category": "Đồ ăn vặt & KTX",
      "type": "2hand",
      "price": 22000,
      "oldPrice": 30000,
      "school": "Học viện Báo chí & Tuyên truyền",
      "location": "Cổng Xuân Thủy / KTX Cầu Giấy",
      "condition": "Mới 100% - Date xa nguyên gói",
      "sellerName": "Quang Huy",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 9,
      "stock": 3,
      "image": "/products/prod-19.jpg",
      "description": "Mua nguyên thùng ăn không hết nên chia lại combo 5 gói mì Kokomi 90 vị Tôm Chua Cay gói to ăn no nê. Hạn sử dụng còn dài, bảo quản nơi khô ráo, tiện cho các bạn thức khuya chạy deadline hoặc dự trữ trong phòng KTX.",
      "details": {
        "usageDuration": "Hàng mới nguyên gói chưa mở",
        "warrantyNote": "Kiểm tra hạn sử dụng trực tiếp khi giao tại cổng trường"
      },
      "createdAt": "2026-12-13T09:00:00.000Z"
    },
    {
      "id": "prod-20",
      "title": "Két sắt chống cháy Việt Tiệp khóa cơ xoay số bảo mật cho phòng trọ & CLB",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 950000,
      "oldPrice": 2300000,
      "school": "ĐH Thương mại",
      "location": "Hồ Tùng Mậu / Mai Dịch, Cầu Giấy",
      "condition": "Còn 82% - Khóa cơ & chìa chắc chắn",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-20.jpg",
      "description": "Két sắt Việt Tiệp chính hãng chống cháy, thân thép đúc nặng tay, kết hợp khóa chìa và núm xoay mã số cơ an toàn. Lớp sơn bên ngoài có vài vết bong nhẹ theo thời gian nhưng bản lề, tay nắm và ổ khóa hoạt động trơn tru, hợp cho phòng trọ đông người hoặc CLB cất quỹ và giấy tờ.",
      "details": {
        "usageDuration": "Đã dùng ở phòng trọ 2 năm",
        "warrantyNote": "Hướng dẫn mở mã số và bàn giao đủ chìa khóa khi nhận"
      },
      "createdAt": "2026-12-13T09:10:00.000Z"
    },
    {
      "id": "prod-21",
      "title": "Nước hoa nữ MAYCREATE Magic Forest Eau de Parfum 30ml hương ngọt dịu",
      "category": "Chăm sóc cá nhân",
      "type": "2hand",
      "price": 55000,
      "oldPrice": 110000,
      "school": "THPT Chu Văn An",
      "location": "Cổng trường Thụy Khuê / Tây Hồ",
      "condition": "Mới 95% - Còn gần đầy chai 30ml",
      "sellerName": "Khánh Linh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 5,
      "stock": 2,
      "image": "/products/prod-21.jpg",
      "description": "Chai nước hoa MAYCREATE Gather Beauty dòng Magic Forest dung tích 30ml, thiết kế chai thủy tinh nắp vàng in họa tiết chú cáo dễ thương. Mùi hương hoa cỏ pha gỗ nhẹ nhàng, không nồng gắt, hợp dùng đi học hoặc đi chơi. Mới xịt thử vài lần nên còn gần như nguyên chai.",
      "details": {
        "usageDuration": "Mới xịt thử 3-4 lần",
        "warrantyNote": "Kiểm tra vòi xịt và lượng nước hoa trực tiếp khi nhận"
      },
      "createdAt": "2026-12-13T09:20:00.000Z"
    },
    {
      "id": "prod-22",
      "title": "Sữa dưỡng thể Vaseline Gluta-Hya Overnight Radiance Repair 330ml",
      "category": "Chăm sóc cá nhân",
      "type": "2hand",
      "price": 115000,
      "oldPrice": 189000,
      "school": "ĐH Ngoại thương (FTU)",
      "location": "Cổng Chùa Láng / Đống Đa",
      "condition": "Mới 96% - Còn khoảng 90% tuýp",
      "sellerName": "Khánh Linh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 6,
      "stock": 3,
      "image": "/products/prod-22.jpg",
      "description": "Sữa dưỡng thể ban đêm Vaseline Healthy Bright Gluta-Hya Serum Burst Lotion bản xanh dương đậm 330ml, chứa GlutaGlow mạnh gấp 10 lần Vitamin C, Hyaluron và Amino Peptide Complex. Kết cấu thấm nhanh không bết dính, mới mở dùng vài lần do đổi dòng khác nên pass lại giá mềm.",
      "details": {
        "usageDuration": "Mới mở nắp dùng vài lần",
        "warrantyNote": "Bao check tem nhãn và hạn sử dụng khi nhận tại Chùa Láng"
      },
      "createdAt": "2026-12-13T09:30:00.000Z"
    },
    {
      "id": "prod-23",
      "title": "Bình giữ nhiệt inox màu xanh dương IELTS Mentor 500ml gọn nhẹ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 65000,
      "oldPrice": 150000,
      "school": "ĐH Hà Nội (HANU)",
      "location": "Cổng Km9 Nguyễn Trãi / Thanh Xuân",
      "condition": "Còn 90% - Giữ nóng lạnh tốt",
      "sellerName": "Khánh Linh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 2,
      "image": "/products/prod-23.jpg",
      "description": "Bình giữ nhiệt dáng trụ màu xanh dương nhám in logo IELTS Mentor, dung tích khoảng 500ml gọn gàng bỏ vừa ngăn hông balo đi học. Vỏ ngoài có một vết xước nhẹ trên thân, gioăng nắp kín không rỉ nước, giữ đá hoặc trà nóng tốt suốt buổi học.",
      "details": {
        "usageDuration": "Đã dùng vài tháng, ít mang ra ngoài",
        "warrantyNote": "Kiểm tra nắp vặn và lòng bình trực tiếp khi nhận"
      },
      "createdAt": "2026-12-13T09:40:00.000Z"
    },
    {
      "id": "prod-24",
      "title": "Bàn phím cơ TKL 87 phím vỏ trắng phối keycap trắng đen hồng pastel",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 480000,
      "oldPrice": 850000,
      "school": "Học viện Công nghệ Bưu chính Viễn thông (PTIT)",
      "location": "Km10 Nguyễn Trãi / Hà Đông",
      "condition": "Mới 94% - Gõ mượt, đủ phím",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 5,
      "stock": 1,
      "image": "/products/prod-24.jpg",
      "description": "Bàn phím cơ layout TKL 87 phím tiết kiệm diện tích bàn học, case trắng sạch sẽ phối bộ keycap trắng - đen điểm nhấn hồng pastel ở phím ESC, Enter, Space và cụm mũi tên. Phím bấm nảy đều, không double click, hợp cho sinh viên code, gõ luận văn hoặc chơi game.",
      "details": {
        "usageDuration": "Đã dùng 5 tháng, vệ sinh thường xuyên",
        "warrantyNote": "Bao test từng phím trực tiếp hoặc qua KnosPay 3 ngày"
      },
      "createdAt": "2026-12-13T09:45:00.000Z"
    },
    {
      "id": "prod-25",
      "title": "Chuột gaming không dây màu đen nhám đã dán sẵn grip tape chống trượt",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 390000,
      "oldPrice": 750000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Parabol / KTX Bách Khoa",
      "condition": "Mới 95% - Click nảy, pin bền",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 4,
      "stock": 2,
      "image": "/products/prod-25.jpg",
      "description": "Chuột gaming không dây dáng gọn nhẹ màu đen nhám có 2 nút hông và nút chỉnh DPI nhanh, đã dán sẵn bộ grip tape họa tiết chống trơn mồ hôi tay trên 2 nút chính. Mắt đọc nhạy, con lăn êm, phù hợp mang theo laptop đi học lẫn giải trí.",
      "details": {
        "usageDuration": "Đã dùng 4 tháng",
        "warrantyNote": "Test click, con lăn và kết nối tại cổng trường hoặc qua KnosPay"
      },
      "createdAt": "2026-12-13T09:50:00.000Z"
    },
    {
      "id": "prod-26",
      "title": "Laptop Lenovo IdeaPad 15.6 inch màu đen có bàn phím số dùng học tập văn phòng",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 3200000,
      "oldPrice": 6500000,
      "school": "ĐH Giao thông Vận tải (UTC)",
      "location": "Cổng Cầu Giấy / Láng Thượng",
      "condition": "Còn 86% - Màn sáng đẹp, kèm sạc",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-26.jpg",
      "description": "Laptop Lenovo IdeaPad màn hình lớn 15.6 inch kèm bàn phím fullsize có cụm phím số bên phải rất tiện nhập liệu, làm Excel, Word, lướt web học online và code cơ bản. Đầy đủ cổng LAN, USB, đi kèm bộ sạc zin. Lên đời máy mới nên để lại giá mềm cho tân sinh viên.",
      "details": {
        "usageDuration": "Dùng học đại học 2 năm",
        "warrantyNote": "Khuyên giao dịch qua KnosPay, bao test máy 7 ngày"
      },
      "createdAt": "2026-12-13T09:55:00.000Z"
    },
    {
      "id": "prod-27",
      "title": "Máy tính khoa học Casio fx-580VN X ClassWiz chính hãng cho HSSV",
      "category": "Sách & Dụng cụ học tập",
      "type": "2hand",
      "price": 420000,
      "oldPrice": 680000,
      "school": "THPT Chuyên Hà Nội - Amsterdam",
      "location": "Cổng Hoàng Minh Giám / Cầu Giấy",
      "condition": "Mới 95% - Chữ phím rõ, màn nét",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 11,
      "stock": 2,
      "image": "/products/prod-27.jpg",
      "description": "Máy tính cầm tay Casio fx-580VN X ClassWiz chính hãng được phép mang vào phòng thi THPT Quốc gia và đại học. Màn hình hiển thị sắc nét, toàn bộ chữ trên phím còn rõ ràng không mờ, bấm nhạy không liệt phím. Có sẵn 2 chiếc pass lại cho các bạn ôn thi.",
      "details": {
        "usageDuration": "Dùng ôn thi THPT 1 năm",
        "warrantyNote": "Bao kiểm tra QR chính hãng và test chế độ giải phương trình trực tiếp"
      },
      "createdAt": "2026-12-13T10:00:00.000Z"
    },
    {
      "id": "prod-28",
      "title": "Router phát Wi-Fi 6 ZTE China Mobile 4 râu tốc độ cao cho phòng trọ",
      "category": "Thiết bị mạng & Điện tử",
      "type": "2hand",
      "price": 320000,
      "oldPrice": 620000,
      "school": "ĐH FPT Hà Nội",
      "location": "Khu CNC Hòa Lạc / Thạch Thất",
      "condition": "Còn 92% - Sóng khỏe, nguyên tem",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 6,
      "stock": 2,
      "image": "/products/prod-28.jpg",
      "description": "Bộ phát Wi-Fi chuẩn Wi-Fi 6 của ZTE bản China Mobile thiết kế 4 ăng-ten ngoài xuyên tường tốt, chịu tải ổn định cho phòng trọ 3-5 sinh viên học online, họp nhóm và chơi game ít lag. Còn nguyên tem bảo hành, tặng kèm nguồn adapter.",
      "details": {
        "usageDuration": "Đã dùng 8 tháng ở phòng trọ",
        "warrantyNote": "Hỗ trợ cài sẵn tên và mật khẩu Wi-Fi, bao test 3 ngày qua KnosPay"
      },
      "createdAt": "2026-12-13T10:05:00.000Z"
    },
    {
      "id": "prod-29",
      "title": "Bộ chia mạng Switch mini MERCUSYS 5 cổng nhỏ gọn cho phòng trọ sinh viên",
      "category": "Thiết bị mạng & Điện tử",
      "type": "2hand",
      "price": 95000,
      "oldPrice": 180000,
      "school": "ĐH Thủy Lợi",
      "location": "Ngõ 175 Tây Sơn / Đống Đa",
      "condition": "Mới 96% - Cắm là chạy, đủ 5 cổng",
      "sellerName": "Quang Huy",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 4,
      "stock": 3,
      "image": "/products/prod-29.jpg",
      "description": "Bộ chia cổng mạng LAN Switch mini MERCUSYS 5 cổng màu đen siêu gọn, cắm dây mạng là tự nhận không cần cấu hình phức tạp. Phù hợp phòng trọ ở ghép muốn chia dây LAN ổn định cho nhiều laptop và PC cùng lúc.",
      "details": {
        "usageDuration": "Đã dùng 6 tháng, hoạt động ổn định",
        "warrantyNote": "Kèm củ nguồn, test đủ 5 cổng đèn báo sáng khi giao nhận"
      },
      "createdAt": "2026-12-13T10:10:00.000Z"
    },
    {
      "id": "prod-30",
      "title": "Smart TV Samsung 43 inch viền mỏng màu đen đủ chân đế để bàn",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 3600000,
      "oldPrice": 7900000,
      "school": "ĐH Sư phạm Hà Nội",
      "location": "136 Xuân Thủy / Cầu Giấy",
      "condition": "Còn 90% - Không sọc, không đốm sáng",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 1,
      "stock": 1,
      "image": "/products/prod-30.jpg",
      "description": "Tivi Samsung màn hình phẳng khoảng 43 inch thiết kế viền mỏng hiện đại, đủ cặp chân đế chữ V chắc chắn. Hình ảnh sắc nét, loa rõ, không lỗi sọc hay điểm chết. Chuyển phòng trọ nhỏ hơn nên nhượng lại cho nhóm sinh viên ở chung hoặc CLB cần màn hình lớn.",
      "details": {
        "usageDuration": "Đã dùng 1.5 năm ở phòng trọ",
        "warrantyNote": "Xem và test YouTube/HDMI trực tiếp tại Xuân Thủy, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T10:15:00.000Z"
    },
    {
      "id": "prod-31",
      "title": "Combo bộ dàn âm thanh 3 thớt LISTENSOUND (Đẩy SR-27 + Vang + Đầu thu Mic LS-M2006)",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 4200000,
      "oldPrice": 8500000,
      "school": "ĐH Văn hóa Hà Nội",
      "location": "418 La Thành / Đống Đa",
      "condition": "Còn 88% - Đủ 3 thớt nguyên tem",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 1,
      "stock": 1,
      "image": "/products/prod-31.jpg",
      "description": "Trọn bộ 3 thiết bị âm thanh LISTENSOUND đồng bộ gồm: cục đẩy công suất 2 kênh SR-27, vang chỉnh Echo/Mic/Music có cổng USB/Bluetooth/Optical và đầu thu micro không dây UHF LS-M2006. Rất hợp cho CLB văn nghệ, hội trường nhỏ hoặc nhóm tổ chức sự kiện sinh viên.",
      "details": {
        "usageDuration": "Dùng cho sự kiện CLB, bảo quản tủ gỗ",
        "warrantyNote": "Hẹn test đầy đủ 3 thớt trực tiếp tại Đống Đa, hỗ trợ giữ tiền KnosPay"
      },
      "createdAt": "2026-12-13T10:20:00.000Z"
    },
    {
      "id": "prod-32",
      "title": "Loa sub điện DMX thùng gỗ sơn sần lưới thép công suất lớn cho CLB & sự kiện",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 2800000,
      "oldPrice": 5500000,
      "school": "Học viện Âm nhạc Quốc gia Việt Nam",
      "location": "Hào Nam / Đống Đa",
      "condition": "Còn 92% - Bass uy lực, nguyên tem DMX",
      "sellerName": "Quang Huy",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 2,
      "stock": 2,
      "image": "/products/prod-32.jpg",
      "description": "Loa siêu trầm điện DMX (Powered Subwoofer) thùng gỗ phủ sơn sần chống trầy, mặt lưới sắt dập lỗ chắc chắn còn nguyên tem nhãn chính hãng. Âm trầm đánh gọn và lực, ghép cùng dàn sự kiện CLB, phòng tập nhảy hoặc quán cà phê sinh viên rất ổn.",
      "details": {
        "usageDuration": "Ít dùng, đặt cố định trong phòng",
        "warrantyNote": "Test âm thanh trực tiếp tại Hào Nam, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T10:25:00.000Z"
    },
    {
      "id": "prod-33",
      "title": "Vợt muỗi điện sạc pin thân trắng viền cam gọn nhẹ cho phòng trọ KTX",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 55000,
      "oldPrice": 120000,
      "school": "ĐH Văn hóa Hà Nội",
      "location": "418 La Thành / Đống Đa",
      "condition": "Mới 92% - Pin khỏe, lưới chắc",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 6,
      "stock": 2,
      "image": "/products/prod-33.jpg",
      "description": "Vợt bắt muỗi sạc điện thiết kế màu trắng phối viền cam nổi bật, công tắc bấm màu xanh dễ thao tác. Lưới 3 lớp đánh điện nhạy, pin sạc giữ điện lâu, rất cần cho phòng trọ sinh viên hoặc ký túc xá mùa nồm ẩm.",
      "details": {
        "usageDuration": "Đã dùng 3 tháng",
        "warrantyNote": "Test sạc và độ nhạy lưới trực tiếp khi giao nhận"
      },
      "createdAt": "2026-12-13T10:30:00.000Z"
    },
    {
      "id": "prod-34",
      "title": "Máy in laser trắng đen Canon LBP2900 huyền thoại kèm nguyên hộp",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 1850000,
      "oldPrice": 3450000,
      "school": "Học viện Ngân hàng",
      "location": "12 Chùa Bộc / Đống Đa",
      "condition": "Còn 90% - Bản in đậm, đủ hộp",
      "sellerName": "Minh Anh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-34.jpg",
      "description": "Máy in laser đơn năng Canon Laser Shot LBP2900 nổi tiếng bền bỉ, hộp mực dễ nạp rẻ, in giáo trình và báo cáo đồ án siêu nét không kẹt giấy. Máy còn sạch đẹp và giữ nguyên vỏ hộp giấy, rất hợp cho nhóm sinh viên ở chung hoặc CLB.",
      "details": {
        "usageDuration": "Đã dùng hơn 1 năm in tài liệu học",
        "warrantyNote": "Bao in test thử 5-10 trang trực tiếp, hỗ trợ KnosPay 3 ngày"
      },
      "createdAt": "2026-12-13T10:35:00.000Z"
    },
    {
      "id": "prod-35",
      "title": "Gimbal chống rung điện thoại 3 trục Hohem G7 Pro fullbox kèm tripod mini",
      "category": "Âm thanh & Điện tử",
      "type": "2hand",
      "price": 950000,
      "oldPrice": 1850000,
      "school": "THPT Kim Liên",
      "location": "Ngõ 4C Đặng Văn Ngữ / Đống Đa",
      "condition": "Mới 95% - Đủ hộp và chân tripod",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 4,
      "stock": 1,
      "image": "/products/prod-35.jpg",
      "description": "Tay cầm chống rung 3 trục Hohem G7 Pro màu đen đi kèm chân đế tripod mini và hộp đựng đầy đủ. Chống rung mượt khi quay vlog, bài tập truyền thông, clip sự kiện CLB hoặc TikTok. Motor chạy êm, pin trâu, kẹp chắc hầu hết smartphone.",
      "details": {
        "usageDuration": "Dùng quay vài dự án môn học",
        "warrantyNote": "Gắn điện thoại test cân bằng và các chế độ quay qua KnosPay"
      },
      "createdAt": "2026-12-13T10:40:00.000Z"
    },
    {
      "id": "prod-36",
      "title": "Điện thoại iPhone 6s Plus màu bạc (Silver) làm máy phụ nghe gọi ổn định",
      "category": "Điện thoại & Phụ kiện",
      "type": "2hand",
      "price": 1250000,
      "oldPrice": 2800000,
      "school": "ĐH Thủy Lợi",
      "location": "Ngõ 175 Tây Sơn / Đống Đa",
      "condition": "Còn 86% - Màn to 5.5 inch, vân tay nhạy",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 5,
      "stock": 1,
      "image": "/products/prod-36.jpg",
      "description": "iPhone 6s Plus phiên bản màu bạc vỏ nhôm nguyên khối còn sáng đẹp, màn hình lớn 5.5 inch dễ đọc tài liệu và xem video. Máy chạy ổn định các ứng dụng cơ bản, thích hợp làm máy phụ nghe gọi, nhận mã OTP, phát Wi-Fi hoặc cho học sinh dùng liên lạc.",
      "details": {
        "usageDuration": "Máy phụ giữ kỹ",
        "warrantyNote": "Bao check iCloud sạch, test loa mic và Touch ID qua KnosPay"
      },
      "createdAt": "2026-12-13T10:45:00.000Z"
    },
    {
      "id": "prod-37",
      "title": "Máy giặt cửa trước Electrolux UltimateCare 500 màu bạc Inverter tiết kiệm điện",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 4200000,
      "oldPrice": 8900000,
      "school": "ĐH Công nghiệp Hà Nội",
      "location": "Cổng chính Nhổn / Bắc Từ Liêm",
      "condition": "Còn 90% - Vắt êm, bảng điều khiển nét",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 1,
      "stock": 1,
      "image": "/products/prod-37.jpg",
      "description": "Máy giặt lồng ngang Electrolux UltimateCare 500 vỏ màu bạc hiện đại, động cơ Inverter chạy êm và tiết kiệm điện nước, còn nguyên tem nhãn thông số mặt trước. Nhóm sinh viên ra trường trả nhà nguyên căn nên nhượng lại giá tốt cho các bạn ở ghép.",
      "details": {
        "usageDuration": "Đã dùng 1.5 năm ở nhà trọ",
        "warrantyNote": "Hẹn xem và chạy thử chu trình giặt vắt trực tiếp, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T10:50:00.000Z"
    },
    {
      "id": "prod-38",
      "title": "Tủ lạnh Toshiba 2 cánh ngăn đá trên màu đen xám Inverter làm lạnh sâu",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 2850000,
      "oldPrice": 5800000,
      "school": "ĐH Kinh tế Quốc dân (NEU)",
      "location": "Cổng Trần Đại Nghĩa / Giải Phóng",
      "condition": "Còn 92% - Chạy êm, khay kính đầy đủ",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-38.jpg",
      "description": "Tủ lạnh 2 cánh Toshiba tông đen xám sang trọng, ngăn đá trên rộng rãi, làm lạnh nhanh và tiết kiệm điện năng. Thân tủ sạch đẹp không móp méo, gioăng cửa hít kín, rất phù hợp cho phòng trọ 2-4 sinh viên trữ đồ ăn cả tuần.",
      "details": {
        "usageDuration": "Đã dùng 1 năm, vệ sinh sạch sẽ",
        "warrantyNote": "Cắm điện test độ lạnh trực tiếp trước khi vận chuyển"
      },
      "createdAt": "2026-12-13T10:55:00.000Z"
    },
    {
      "id": "prod-39",
      "title": "Bếp gas âm đôi mặt kính cường lực đen họa tiết xanh Japan Technology",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 680000,
      "oldPrice": 1550000,
      "school": "ĐHQG Hà Nội",
      "location": "KTX Mễ Trì / Xuân Thủy, Cầu Giấy",
      "condition": "Còn 88% - Kính sạch, 2 lò đánh lửa nhạy",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-39.jpg",
      "description": "Bếp gas âm 2 vùng nấu mặt kính cường lực màu đen phối hoa văn xanh trắng dễ lau chùi dầu mỡ. Kiềng thép dày chịu lực tốt, 2 họng đốt lửa xanh đều, phù hợp lắp cho chung cư mini hoặc nhà trọ sinh viên nấu ăn hàng ngày.",
      "details": {
        "usageDuration": "Đã dùng 1 năm",
        "warrantyNote": "Kiểm tra mặt kính và đánh lửa trực tiếp khi nhận"
      },
      "createdAt": "2026-12-13T11:00:00.000Z"
    },
    {
      "id": "prod-40",
      "title": "Laptop Apple MacBook vỏ nhôm màu bạc chạy macOS mượt cho sinh viên học tập",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 5400000,
      "oldPrice": 13500000,
      "school": "ĐH Hà Nội (HANU)",
      "location": "Km9 Nguyễn Trãi / Thanh Xuân",
      "condition": "Còn 88% - Vỏ nhôm đẹp, màn sáng rõ",
      "sellerName": "Tuấn Kiệt",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-40.jpg",
      "description": "MacBook vỏ nhôm nguyên khối màu bạc mỏng nhẹ, dễ bỏ balo mang lên giảng đường và thư viện. Màn hình hiển thị trong trẻo, bàn phím gõ êm, loa hay, chạy mượt Word, PowerPoint, trình duyệt web và code cơ bản. Đổi lên máy cấu hình cao hơn nên để lại giá sinh viên.",
      "details": {
        "usageDuration": "Dùng học đại học, giữ gìn cẩn thận",
        "warrantyNote": "Khuyên dùng KnosPay, bao test pin và toàn bộ chức năng 7 ngày"
      },
      "createdAt": "2026-12-13T11:05:00.000Z"
    },
    {
      "id": "prod-41",
      "title": "Bếp gas đơn mặt inox Mantis nhỏ gọn cho phòng trọ sinh viên",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 160000,
      "oldPrice": 340000,
      "school": "ĐH Xây dựng Hà Nội",
      "location": "Cổng Giải Phóng / KTX ĐH Xây dựng",
      "condition": "Còn 88% - Đánh lửa nhạy, dễ vệ sinh",
      "sellerName": "Đức Mạnh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 7,
      "stock": 2,
      "image": "/products/prod-41.jpg",
      "description": "Bếp gas đơn đặt nổi thương hiệu Mantis (Made in Vietnam), mặt inox sáng bóng chống gỉ và dễ lau chùi. Kiềng chắc chắn, núm vặn đánh lửa nhạy, thiết kế gọn gàng tiết kiệm diện tích góc bếp phòng trọ sinh viên.",
      "details": {
        "usageDuration": "Đã dùng 8 tháng",
        "warrantyNote": "Kiểm tra đánh lửa và kiềng bếp trực tiếp khi nhận"
      },
      "createdAt": "2026-12-13T11:10:00.000Z"
    },
    {
      "id": "prod-42",
      "title": "Tủ lạnh Funiki Hòa Phát 2 cánh màu đen làm lạnh nhanh cho phòng trọ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 2150000,
      "oldPrice": 4300000,
      "school": "ĐH Ngoại thương (FTU)",
      "location": "Cổng Chùa Láng / Đống Đa",
      "condition": "Còn 90% - Làm đá nhanh, chạy êm",
      "sellerName": "Gia Bảo",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-42.jpg",
      "description": "Tủ lạnh 2 cánh Funiki của Hòa Phát màu đen bóng dễ phối nội thất, nổi tiếng bền bỉ và tiết kiệm điện. Ngăn đông làm đá nhanh, ngăn mát chứa đủ rau củ và thức ăn cho 2-3 bạn sinh viên ở ghép. Chuyển trọ sang phòng có sẵn đồ nên pass gấp.",
      "details": {
        "usageDuration": "Đã dùng hơn 1 năm",
        "warrantyNote": "Bao test lạnh tại phòng trọ, hỗ trợ thanh toán KnosPay"
      },
      "createdAt": "2026-12-13T11:15:00.000Z"
    },
    {
      "id": "prod-43",
      "title": "Điện thoại Xiaomi Redmi camera 108MP màu đen bóng pin trâu chiến học tập & giải trí",
      "category": "Điện thoại & Phụ kiện",
      "type": "2hand",
      "price": 2350000,
      "oldPrice": 4690000,
      "school": "THPT Chuyên Hà Nội - Amsterdam",
      "location": "Hoàng Minh Giám / Cầu Giấy",
      "condition": "Mới 93% - Camera 108MP nét, mặt lưng bóng",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 4,
      "stock": 1,
      "image": "/products/prod-43.jpg",
      "description": "Smartphone Xiaomi Redmi mặt lưng đen xám bóng sang trọng, nổi bật với cụm camera chính 108MP chụp ảnh bài giảng trên bảng hay chụp kỷ yếu đều rõ nét. Pin dung lượng cao dùng thoải mái cả ngày học, chạy mượt đa nhiệm và game nhẹ.",
      "details": {
        "usageDuration": "Đã dùng 7 tháng",
        "warrantyNote": "Bao test màn hình, camera, sạc nhanh 7 ngày qua KnosPay"
      },
      "createdAt": "2026-12-13T11:20:00.000Z"
    },
    {
      "id": "prod-44",
      "title": "Combo trọn bộ bình gas Petrolimex 12kg kèm dây van và bếp gas đơn phòng trọ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 480000,
      "oldPrice": 1050000,
      "school": "Học viện Tài chính",
      "location": "Đức Thắng / Bắc Từ Liêm",
      "condition": "Còn 87% - Đủ vỏ bình, dây van & bếp",
      "sellerName": "Gia Bảo",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-44.jpg",
      "description": "Thanh lý trọn bộ đồ nấu bếp chuyển trọ gồm vỏ bình gas Petrolimex màu xanh chính hãng, van khóa an toàn, dây dẫn gas chịu áp lực màu cam và bếp gas đơn mặt sáng. Mua về chỉ việc đặt lên nấu ngay, tiết kiệm đáng kể chi phí cho tân sinh viên.",
      "details": {
        "usageDuration": "Đã dùng 1 năm ở phòng trọ",
        "warrantyNote": "Kiểm tra van dây và đánh lửa bếp trực tiếp khi giao nhận"
      },
      "createdAt": "2026-12-13T11:25:00.000Z"
    },
    {
      "id": "prod-45",
      "title": "Nồi chiên không dầu Nineshield vỏ inox phối đen dung tích lớn 2 núm xoay cơ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 420000,
      "oldPrice": 890000,
      "school": "THPT Việt Đức",
      "location": "47 Lý Thường Kiệt / Hoàn Kiếm",
      "condition": "Mới 92% - Chống dính tốt, chỉnh 200°C",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": false,
      "sold": 5,
      "stock": 1,
      "image": "/products/prod-45.jpg",
      "description": "Nồi chiên không dầu Nineshield thiết kế vỏ bạc phối đen sạch sẽ, sử dụng 2 núm vặn cơ chỉnh nhiệt độ tối đa 200°C và hẹn giờ 30 phút cực bền. Tiện nướng thịt, làm khoai tây, hâm đồ ăn nhanh gọn cho sinh viên ở trọ không cần dầu mỡ.",
      "details": {
        "usageDuration": "Đã dùng 5 tháng, lau rửa kỹ",
        "warrantyNote": "Cắm điện kiểm tra nhiệt và quạt đối lưu khi nhận"
      },
      "createdAt": "2026-12-13T11:30:00.000Z"
    },
    {
      "id": "prod-46",
      "title": "Quạt lửng để bàn cánh xám khung lồng thép chắc chắn cho phòng KTX",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 150000,
      "oldPrice": 320000,
      "school": "THPT Tùng Thiện",
      "location": "Cổng trường THPT Tùng Thiện / Sơn Tây",
      "condition": "Còn 86% - Gió mát đều, chạy êm",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": false,
      "sold": 6,
      "stock": 2,
      "image": "/products/prod-46.jpg",
      "description": "Quạt điện dáng lửng màu xám đậm, lồng thép nan khít an toàn và cánh nhựa 3 lá tạo gió mát dịu, ít ồn khi ngủ hoặc ngồi học khuya. Chân đế vững chắc, có đủ 3 mức tốc độ gió và túp năng quay trái phải hoạt động bình thường.",
      "details": {
        "usageDuration": "Đã dùng 1 mùa hè",
        "warrantyNote": "Cắm điện test đủ 3 số gió và túp năng trực tiếp"
      },
      "createdAt": "2026-12-13T11:35:00.000Z"
    },
    {
      "id": "prod-47",
      "title": "Nồi chiên không dầu Gaabor màu trắng kem viền vàng đồng thiết kế tối giản",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 490000,
      "oldPrice": 950000,
      "school": "Học viện Nông nghiệp Việt Nam",
      "location": "Trâu Quỳ / Gia Lâm",
      "condition": "Mới 94% - Đẹp gọn, lòng nồi ít trầy",
      "sellerName": "Tuấn Kiệt",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 4,
      "stock": 1,
      "image": "/products/prod-47.jpg",
      "description": "Nồi chiên không dầu Gaabor dáng bo tròn màu trắng kem thanh lịch phối núm xoay mạ vàng đồng rất hợp decor góc bếp phòng trọ. Nóng nhanh, dễ rút khay vệ sinh, dung tích vừa đủ cho 1-2 sinh viên tự nấu ăn tiết kiệm.",
      "details": {
        "usageDuration": "Đã dùng 4 tháng, ít nấu",
        "warrantyNote": "Test nguồn nóng trực tiếp khi nhận, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T11:40:00.000Z"
    },
    {
      "id": "prod-48",
      "title": "Giày chạy bộ thể thao phối màu xanh dương ombre xám đế trắng siêu nhẹ",
      "category": "Thể thao & CLB",
      "type": "2hand",
      "price": 290000,
      "oldPrice": 680000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Trần Đại Nghĩa / Hai Bà Trưng",
      "condition": "Mới 93% - Đế êm, vải lưới thoáng khí",
      "sellerName": "Quang Huy",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-48.jpg",
      "description": "Đôi giày thể thao thân vải mesh thoáng khí phối màu chuyển sắc xanh dương sang xám cá tính, đế foam trắng đàn hồi êm chân. Rất thích hợp mang đi học thể chất, chạy bộ công viên hoặc đi học hàng ngày. Form còn căng đẹp, mới mang vài lần.",
      "details": {
        "usageDuration": "Mới đi 4-5 buổi chạy bộ",
        "warrantyNote": "Hẹn thử size trực tiếp tại cổng trường cho vừa chân"
      },
      "createdAt": "2026-12-13T11:45:00.000Z"
    },
    {
      "id": "prod-49",
      "title": "Giày sneaker thể thao màu trắng phối cam xanh mint trẻ trung năng động",
      "category": "Thể thao & CLB",
      "type": "2hand",
      "price": 340000,
      "oldPrice": 790000,
      "school": "Học viện Âm nhạc Quốc gia Việt Nam",
      "location": "77 Hào Nam / Đống Đa",
      "condition": "Mới 94% - Sạch đẹp, đế còn nguyên vân",
      "sellerName": "Minh Anh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 5,
      "stock": 1,
      "image": "/products/prod-49.jpg",
      "description": "Giày thể thao màu trắng chủ đạo nhấn chi tiết cam và xanh mint cực nổi bật, dễ phối cùng quần jeans, jogger hay đồng phục thể dục. Thân giày giữ form gọn, lót êm, đã vệ sinh sạch sẽ trước khi đăng pass lại do mua nhầm rộng nửa size.",
      "details": {
        "usageDuration": "Đi được 2-3 lần, còn rất mới",
        "warrantyNote": "Cho đi thử thoải mái tại điểm hẹn cổng trường"
      },
      "createdAt": "2026-12-13T11:50:00.000Z"
    },
    {
      "id": "prod-50",
      "title": "Nồi chiên không dầu BlueStone màu đen nhám trụ tròn sang trọng",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 690000,
      "oldPrice": 1490000,
      "school": "ĐH Giao thông Vận tải (UTC)",
      "location": "Cổng Cầu Giấy / Láng Thượng",
      "condition": "Mới 95% - Nguyên tem hãng, hoạt động êm",
      "sellerName": "Quang Huy",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-50.jpg",
      "description": "Nồi chiên không dầu chính hãng BlueStone màu đen nhám ít bám bẩn, thiết kế trụ tròn hiện đại, núm chỉnh nhiệt và thời gian thao tác mượt. Gia nhiệt đều giúp đồ ăn giòn ngoài mềm trong, giữ kỹ còn gần như mới.",
      "details": {
        "usageDuration": "Đã dùng 3 tháng",
        "warrantyNote": "Bao test nhiệt và khay chống dính qua KnosPay 3 ngày"
      },
      "createdAt": "2026-12-13T11:55:00.000Z"
    },
    {
      "id": "prod-51",
      "title": "Laptop ASUS VivoBook màu bạc màn hình lớn có phím số cho sinh viên",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 5200000,
      "oldPrice": 11900000,
      "school": "ĐH FPT Hà Nội",
      "location": "Khu CNC Hòa Lạc / Thạch Thất",
      "condition": "Mới 92% - Màn đẹp, phím số tiện nhập liệu",
      "sellerName": "Gia Bảo",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-51.jpg",
      "description": "Laptop ASUS thiết kế màu bạc thanh lịch, màn hình hiển thị màu sắc tươi sáng và bàn phím fullsize tích hợp cụm phím số bên phải rất tiện làm bài tập Excel, kế toán, lập trình và thuyết trình. Máy chạy mát, ổn định, tặng kèm bộ sạc đầy đủ.",
      "details": {
        "usageDuration": "Đã dùng 1.5 năm học đại học",
        "warrantyNote": "Khuyên thanh toán qua KnosPay, bao test máy 7 ngày"
      },
      "createdAt": "2026-12-13T12:00:00.000Z"
    },
    {
      "id": "prod-52",
      "title": "Tủ lạnh Panasonic 2 cánh màu bạc ngăn đá Jumbo Ag Clean khử mùi",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 3100000,
      "oldPrice": 6500000,
      "school": "THPT Yên Hòa",
      "location": "Ngõ 251 Nguyễn Khang / Cầu Giấy",
      "condition": "Còn 92% - Sạch đẹp, lạnh sâu tiết kiệm điện",
      "sellerName": "Thảo Vy",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-52.jpg",
      "description": "Tủ lạnh Panasonic 2 cánh màu bạc thiết kế bền bỉ chuẩn Nhật, trang bị ngăn đá lớn Jumbo, ngăn rau củ tươi và công nghệ kháng khuẩn khử mùi Ag Clean. Tủ giữ vệ sinh sạch sẽ, làm lạnh êm ái không đóng tuyết, lý tưởng cho phòng trọ ở ghép.",
      "details": {
        "usageDuration": "Đã dùng hơn 1 năm",
        "warrantyNote": "Xem và kiểm tra độ lạnh trực tiếp, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T12:05:00.000Z"
    },
    {
      "id": "prod-53",
      "title": "Máy giặt cửa trên Sanyo AQUA 8.0kg Mega Power Wash gọn bền cho phòng trọ",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 1650000,
      "oldPrice": 3900000,
      "school": "ĐH Bách Khoa Hà Nội",
      "location": "Cổng Parabol / KTX Bách Khoa",
      "condition": "Còn 90% - Lồng sạch, vắt khỏe",
      "sellerName": "Khánh Linh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-53.jpg",
      "description": "Máy giặt lồng đứng Sanyo AQUA khối lượng giặt 8.0kg màu trắng sạch sẽ, chế độ Mega Power Wash giặt sạch quần áo đồng phục và chăn ga mỏng. Bảng điều khiển nút bấm tiếng Việt rõ ràng dễ dùng, rất kinh tế cho nhóm 2-4 sinh viên.",
      "details": {
        "usageDuration": "Đã dùng 2 năm, vệ sinh lồng định kỳ",
        "warrantyNote": "Hẹn test cấp nước, giặt và vắt trực tiếp trước khi chở"
      },
      "createdAt": "2026-12-13T12:10:00.000Z"
    },
    {
      "id": "prod-54",
      "title": "Lò vi sóng Sharp 800W nút vặn cơ hâm nóng & rã đông nhanh cho KTX",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 780000,
      "oldPrice": 1690000,
      "school": "ĐHQG Hà Nội",
      "location": "KTX Mỹ Đình / Nam Từ Liêm",
      "condition": "Mới 94% - Đĩa xoay đầy đủ, nóng nhanh",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 4,
      "stock": 1,
      "image": "/products/prod-54.jpg",
      "description": "Lò vi sóng Sharp công suất 800W mặt kính đen phối vỏ bạc gọn gàng, điều khiển 2 núm vặn cơ tiếng Việt cực dễ dùng với chức năng hâm nóng và rã đông tiện lợi. Khoang lò sạch không ám mùi, phù hợp sinh viên mang cơm hộp hoặc hâm đồ ăn nhanh.",
      "details": {
        "usageDuration": "Đã dùng 6 tháng",
        "warrantyNote": "Test quay nóng cốc nước trực tiếp tại điểm nhận"
      },
      "createdAt": "2026-12-13T12:15:00.000Z"
    },
    {
      "id": "prod-55",
      "title": "Đàn Piano điện Casio CELVIANO màu gỗ nâu đen 88 phím nặng kèm 3 pedal",
      "category": "Sở thích & Sưu tầm",
      "type": "2hand",
      "price": 7900000,
      "oldPrice": 16500000,
      "school": "THPT Chu Văn An",
      "location": "Cổng trường Thụy Khuê / Tây Hồ",
      "condition": "Còn 92% - Phím nảy đều, âm thanh ấm",
      "sellerName": "Nguyễn Minh Quân",
      "sellerId": "u-demo-thpt",
      "verifiedSeller": true,
      "featured": true,
      "sold": 1,
      "stock": 1,
      "image": "/products/prod-55.jpg",
      "description": "Đàn Piano điện Casio dòng CELVIANO màu gỗ nâu đen (Dark Rosewood) dáng tủ sang trọng, đủ 88 phím nặng mô phỏng piano cơ cùng bộ 3 pedal chắc chắn. Có cổng cắm tai nghe tập đàn ban đêm không làm phiền phòng trọ, rất hợp cho sinh viên yêu nhạc hoặc CLB nghệ thuật.",
      "details": {
        "usageDuration": "Dùng luyện tập tại phòng 1.5 năm",
        "warrantyNote": "Hẹn đến bấm thử đủ 88 phím và pedal, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T12:20:00.000Z"
    },
    {
      "id": "prod-56",
      "title": "Máy tính bảng Apple iPad màu bạc kèm chuột Bluetooth gọn nhẹ ghi chú bài giảng",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 4400000,
      "oldPrice": 8900000,
      "school": "Học viện Báo chí & Tuyên truyền",
      "location": "Cổng Xuân Thủy / Cầu Giấy",
      "condition": "Mới 93% - Mặt lưng sạch, tặng kèm chuột",
      "sellerName": "Trần Đăng Khoa",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-56.jpg",
      "description": "Apple iPad bản màu bạc vỏ nhôm còn rất đẹp, tặng kèm chuột không dây dáng mỏng màu đen tiện thao tác văn bản như laptop mini. Phù hợp cho học sinh, sinh viên đọc giáo trình PDF, ghi chú bài giảng, học tiếng Anh và giải trí mượt mà.",
      "details": {
        "usageDuration": "Đã dùng 1 năm, luôn dùng ốp bảo vệ",
        "warrantyNote": "Bao check iCloud sạch, test cảm ứng và pin 7 ngày qua KnosPay"
      },
      "createdAt": "2026-12-13T12:25:00.000Z"
    },
    {
      "id": "prod-57",
      "title": "Combo bàn học trắng có tủ ngăn kéo + ghế xoay lưới công thái học khung trắng",
      "category": "Đồ gia dụng KTX",
      "type": "2hand",
      "price": 1350000,
      "oldPrice": 2750000,
      "school": "ĐH Luật Hà Nội",
      "location": "87 Nguyễn Chí Thanh / Đống Đa",
      "condition": "Mới 93% - Bàn chắc chắn, ghế ngả êm",
      "sellerName": "Thu Hà",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": true,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-57.jpg",
      "description": "Trọn bộ góc học tập chuẩn minimalist gồm bàn làm việc mặt trắng rộng rãi tích hợp hộc tủ ngăn kéo để sách vở và ghế xoay văn phòng lưng lưới đen khung trắng thoáng khí. Ngồi học hay chạy deadline lâu không đau lưng, chuyển nhà nên pass nhanh cả bộ.",
      "details": {
        "usageDuration": "Đã dùng 8 tháng",
        "warrantyNote": "Xem và kiểm tra piston ghế cùng ray ngăn kéo trực tiếp"
      },
      "createdAt": "2026-12-13T12:30:00.000Z"
    },
    {
      "id": "prod-58",
      "title": "Màn hình máy tính LCD FPT Elead F20RAA 19.5 inch màu đen kèm chân đế",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 650000,
      "oldPrice": 1650000,
      "school": "Học viện Công nghệ Bưu chính Viễn thông (PTIT)",
      "location": "Km10 Nguyễn Trãi / Hà Đông",
      "condition": "Còn 86% - Hiển thị rõ, kèm dây nguồn & cáp",
      "sellerName": "Hoàng Nam",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 3,
      "stock": 1,
      "image": "/products/prod-58.jpg",
      "description": "Màn hình máy tính LCD thương hiệu FPT Elead model F20RAA kích thước gọn gàng, kèm đầy đủ chân đế chắc chắn, dây nguồn và cáp tín hiệu. Phù hợp cho sinh viên mua làm màn hình phụ cắm laptop để mở song song tài liệu, code hoặc học online đỡ mỏi mắt.",
      "details": {
        "usageDuration": "Đã dùng học tập tại nhà",
        "warrantyNote": "Cắm laptop test điểm ảnh và màu sắc trực tiếp, hỗ trợ KnosPay"
      },
      "createdAt": "2026-12-13T12:35:00.000Z"
    },
    {
      "id": "prod-59",
      "title": "Thùng máy tính bàn Case PC FPT học tập văn phòng đủ cổng LAN, USB, VGA",
      "category": "Máy tính & Phụ kiện",
      "type": "2hand",
      "price": 1450000,
      "oldPrice": 3600000,
      "school": "ĐH Kiến trúc Hà Nội",
      "location": "Km10 Nguyễn Trãi / Văn Quán, Hà Đông",
      "condition": "Còn 85% - Hoạt động ổn định, đủ cổng kết nối",
      "sellerName": "Minh Anh",
      "sellerId": "u-demo-uni",
      "verifiedSeller": true,
      "featured": false,
      "sold": 2,
      "stock": 1,
      "image": "/products/prod-59.jpg",
      "description": "Case máy tính để bàn đồng bộ FPT vỏ kim loại chắc chắn, đầy đủ các cổng kết nối phía sau gồm cổng mạng LAN, nhiều cổng USB, xuất hình ảnh và âm thanh, đang cắm chạy ổn định. Phù hợp học sinh, sinh viên cần bộ PC giá rẻ để gõ văn bản, học lập trình cơ bản và tra cứu tài liệu.",
      "details": {
        "usageDuration": "Dùng làm máy bàn học tập",
        "warrantyNote": "Bật máy kiểm tra cấu hình và cổng kết nối trực tiếp qua KnosPay"
      },
      "createdAt": "2026-12-13T12:40:00.000Z"
    }
  ],
  orders: [],
  messages: [
    {
      id: 'msg-1',
      listingId: 'prod-4',
      listingTitle: 'Combo 2 tai nghe IEM COZOY & Shell kim loại kèm DAC USB-C NiceHCK',
      senderRole: 'buyer',
      senderName: 'Minh Quân (THPT Tùng Thiện)',
      text: 'Chào anh, bộ combo 2 tai IEM kèm DAC NiceHCK chiều thứ 6 mình hẹn nghe thử ở cổng Parabol được không ạ?',
      createdAt: '2026-12-12T14:15:00.000Z'
    },
    {
      id: 'msg-2',
      listingId: 'prod-4',
      listingTitle: 'Combo 2 tai nghe IEM COZOY & Shell kim loại kèm DAC USB-C NiceHCK',
      senderRole: 'seller',
      senderName: 'Trần Đăng Khoa',
      text: 'Được nhé, bạn cứ đặt giữ chỗ qua KnosPay rồi chiều thứ 6 mang điện thoại qua cổng Parabol cắm DAC test thoải mái.',
      createdAt: '2026-12-12T14:18:00.000Z'
    }
  ],
  reviews: [
    {
      id: 'rev-1',
      listingId: 'prod-1',
      orderId: 'seed-ord-1',
      reviewerName: 'Đức Mạnh',
      reviewerSchool: 'ĐH Bách Khoa Hà Nội',
      rating: 5,
      comment: 'Máy sấy cầm đằm tay, gió mạnh mà gọn, nhận ngay ở KTX Bách Khoa không mất phí ship.',
      usedKnosPay: false,
      createdAt: '2026-12-12T15:00:00.000Z'
    },
    {
      id: 'rev-2',
      listingId: 'prod-4',
      orderId: 'seed-ord-2',
      reviewerName: 'Thảo Vy',
      reviewerSchool: 'ĐHQG Hà Nội',
      rating: 5,
      comment: 'Tai nghe và DAC giữ rất mới, hộp có sẵn gói hút ẩm. Thanh toán qua KnosPay kiểm tra xong mới giải ngân nên rất yên tâm.',
      usedKnosPay: true,
      createdAt: '2026-12-12T15:20:00.000Z'
    },
    {
      id: 'rev-3',
      listingId: 'prod-10',
      orderId: 'seed-ord-3',
      reviewerName: 'Hải Đăng',
      reviewerSchool: 'THPT Tùng Thiện',
      rating: 5,
      comment: 'Mô hình Gundam ráp sạch ghẻ, khớp cứng cáp, bọc xốp cẩn thận mang về bày bàn học rất ưng.',
      usedKnosPay: true,
      createdAt: '2026-12-12T16:10:00.000Z'
    }
  ]
};

export function readDb() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = structuredClone(SEED_DATA);
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const listings = (Array.isArray(parsed.listings) ? parsed.listings : structuredClone(SEED_DATA.listings)).map((item) => ({
      ...item,
      stock: item.type === '2hand' ? (typeof item.stock === 'number' ? item.stock : 1) : (item.stock ?? null)
    }));
    const orders = (Array.isArray(parsed.orders) ? parsed.orders : []).map((ord) => ({
      ...ord,
      reviewedItemIds: Array.isArray(ord.reviewedItemIds) ? ord.reviewedItemIds : [],
      statusHistory: Array.isArray(ord.statusHistory) ? ord.statusHistory : []
    }));
    return {
      users: Array.isArray(parsed.users) ? parsed.users : structuredClone(SEED_DATA.users),
      listings,
      orders,
      messages: Array.isArray(parsed.messages) ? parsed.messages : structuredClone(SEED_DATA.messages),
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : structuredClone(SEED_DATA.reviews)
    };
  } catch {
    return structuredClone(SEED_DATA);
  }
}

function normalizeDbPayload(parsed) {
  const fallback = structuredClone(SEED_DATA);
  if (!parsed || typeof parsed !== 'object') return fallback;
  const listings = (Array.isArray(parsed.listings) ? parsed.listings : fallback.listings).map((item) => ({
    ...item,
    stock: item.type === '2hand' ? (typeof item.stock === 'number' ? item.stock : 1) : (item.stock ?? null)
  }));
  const orders = (Array.isArray(parsed.orders) ? parsed.orders : []).map((ord) => ({
    ...ord,
    reviewedItemIds: Array.isArray(ord.reviewedItemIds) ? ord.reviewedItemIds : [],
    statusHistory: Array.isArray(ord.statusHistory) ? ord.statusHistory : []
  }));
  return {
    users: Array.isArray(parsed.users) ? parsed.users : fallback.users,
    listings,
    orders,
    messages: Array.isArray(parsed.messages) ? parsed.messages : fallback.messages,
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : fallback.reviews
  };
}

export function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function resetDb() {
  const fresh = structuredClone(SEED_DATA);
  writeDb(fresh);
  return fresh;
}

async function writeSupabaseState(data) {
  const normalized = normalizeDbPayload(data);
  const { error } = await supabase
    .from(SUPABASE_TABLE)
    .upsert(
      { id: SUPABASE_ROW_ID, payload: normalized, updated_at: new Date().toISOString() },
      { onConflict: 'id' }
    );
  if (error) {
    throw new Error(`Lỗi ghi dữ liệu lên Supabase (${SUPABASE_TABLE}): ${error.message}`);
  }
  return normalized;
}

export async function readDbAsync() {
  if (!supabase) return readDb();
  const { data, error } = await supabase
    .from(SUPABASE_TABLE)
    .select('payload')
    .eq('id', SUPABASE_ROW_ID)
    .maybeSingle();
  if (error) {
    throw new Error(`Lỗi đọc dữ liệu từ Supabase (${SUPABASE_TABLE}): ${error.message}`);
  }
  if (!data || !data.payload) {
    return writeSupabaseState(structuredClone(SEED_DATA));
  }
  return normalizeDbPayload(data.payload);
}

export async function writeDbAsync(data) {
  if (!supabase) {
    writeDb(data);
    return normalizeDbPayload(data);
  }
  return writeSupabaseState(data);
}

export async function resetDbAsync() {
  const fresh = structuredClone(SEED_DATA);
  if (!supabase) {
    writeDb(fresh);
    return fresh;
  }
  return writeSupabaseState(fresh);
}
