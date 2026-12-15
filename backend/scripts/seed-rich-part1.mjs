import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '..', 'unico-data.json');

const rawDb = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

const EXTRA_USERS = [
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
  },
  {
    id: 'u-sv-qghn',
    name: 'Lê Hoàng Nam',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐHQG Hà Nội',
    contact: 'nam.lh22@vnu.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-02T09:00:00.000Z'
  },
  {
    id: 'u-sv-ftu',
    name: 'Phạm Khánh Linh',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Ngoại thương (FTU)',
    contact: 'linh.pk@ftu.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-02T10:15:00.000Z'
  },
  {
    id: 'u-sv-fpt',
    name: 'Vũ Đức Mạnh',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH FPT Hà Nội',
    contact: 'manhvdhe180412@fpt.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-03T08:45:00.000Z'
  },
  {
    id: 'u-sv-ptit',
    name: 'Đỗ Quang Huy',
    role: 'Sinh viên ĐH-CĐ',
    school: 'Học viện Công nghệ Bưu chính Viễn thông (PTIT)',
    contact: 'huydq.b22cn@stu.ptit.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-03T14:20:00.000Z'
  },
  {
    id: 'u-sv-hanu',
    name: 'Ngô Tuấn Kiệt',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Hà Nội (HANU)',
    contact: 'kietnt@hanu.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-04T09:10:00.000Z'
  },
  {
    id: 'u-sv-neu',
    name: 'Bùi Minh Anh',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Kinh tế Quốc dân (NEU)',
    contact: 'minhanh.neu@st.neu.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-04T11:30:00.000Z'
  },
  {
    id: 'u-hs-yh',
    name: 'Nguyễn Thảo Vy',
    role: 'Học sinh THPT',
    school: 'THPT Yên Hòa',
    contact: 'thaovy.12d1@yenhoa.edu.vn',
    verifiedMethod: 'card_and_face',
    verified: true,
    createdAt: '2026-12-05T07:50:00.000Z'
  },
  {
    id: 'u-hs-cva',
    name: 'Trịnh Hải Đăng',
    role: 'Học sinh THPT',
    school: 'THPT Chu Văn An',
    contact: 'haidang.cva@chuvanan.edu.vn',
    verifiedMethod: 'card_and_face',
    verified: true,
    createdAt: '2026-12-05T15:00:00.000Z'
  },
  {
    id: 'u-sv-hlu',
    name: 'Đặng Thu Hà',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Luật Hà Nội',
    contact: 'thuhahlu@hlu.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-06T10:00:00.000Z'
  },
  {
    id: 'u-sv-utc',
    name: 'Hoàng Gia Bảo',
    role: 'Sinh viên ĐH-CĐ',
    school: 'ĐH Giao thông Vận tải (UTC)',
    contact: 'baohg@utc.edu.vn',
    verifiedMethod: 'edu_email',
    verified: true,
    createdAt: '2026-12-06T16:20:00.000Z'
  }
];

const baseListings = (rawDb.listings || []).slice(0, 59).map((item) => ({
  ...item,
  image: item.image.startsWith('./products/') ? item.image.replace('./products/', '/products/') : item.image
}));

const soldOutUpdates = {
  'prod-8': { stock: 0, sold: 6 },
  'prod-11': { stock: 0, sold: 8 },
  'prod-43': { stock: 0, sold: 5 },
  'prod-4': { stock: 0, sold: 5 },
  'prod-12': { stock: 0, sold: 7 },
  'prod-24': { stock: 0, sold: 6 },
  'prod-38': { stock: 0, sold: 3 },
  'prod-56': { stock: 0, sold: 4 }
};

for (const lst of baseListings) {
  if (soldOutUpdates[lst.id]) {
    lst.stock = soldOutUpdates[lst.id].stock;
    lst.sold = soldOutUpdates[lst.id].sold;
  }
}

const EXTRA_LISTINGS = [
  {
    id: 'prod-60',
    title: 'Gia sư Toán - Vật Lý 11 & 12 ôn thi THPT Quốc gia 1-1 tại thư viện hoặc online',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 120000,
    oldPrice: 180000,
    school: 'ĐH Bách Khoa Hà Nội',
    location: 'Thư viện Tạ Quang Bửu / Google Meet',
    condition: 'Nhận lịch linh hoạt buổi tối & cuối tuần',
    sellerName: 'Trần Đăng Khoa',
    sellerId: 'u-demo-uni',
    verifiedSeller: true,
    featured: true,
    sold: 19,
    stock: null,
    image: '/products/prod-27.jpg',
    description: 'Sinh viên năm 3 Tự động hóa ĐH Bách Khoa (28.25 điểm khối A00) nhận kèm 1-1 môn Toán & Vật Lý cho các bạn THPT Tùng Thiện, Chu Văn An, Yên Hòa. Có sẵn bộ đề bấm máy Casio fx-580VN X giải nhanh trắc nghiệm.',
    details: {
      turnaround: 'Buổi học 90 phút - gửi tài liệu PDF trước buổi',
      revisions: 'Hỗ trợ giải đáp bài tập qua chat 24/7',
      deliveryFormat: 'Học trực tiếp tại thư viện hoặc Google Meet + bảng vẽ'
    },
    createdAt: '2026-12-13T13:00:00.000Z'
  },
  {
    id: 'prod-61',
    title: 'Cài đặt Windows, Office bản quyền, vệ sinh & tra keo tản nhiệt laptop KTX',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 80000,
    oldPrice: 150000,
    school: 'ĐH Bách Khoa Hà Nội',
    location: 'KTX Bách Khoa / Cổng Trần Đại Nghĩa',
    condition: 'Làm lấy ngay trong 45 phút',
    sellerName: 'Trần Đăng Khoa',
    sellerId: 'u-demo-uni',
    verifiedSeller: true,
    featured: true,
    sold: 27,
    stock: null,
    image: '/products/prod-51.jpg',
    description: 'Nhận cài lại Win 10/11 mượt nhẹ, cài trọn bộ Word/Excel/PowerPoint, AutoCAD, VS Code, dọn bụi quạt gió và tra keo tản nhiệt Arctic MX-4 cho laptop sinh viên. Làm trực tiếp trước mặt hoặc qua KnosPay bảo hành 30 ngày.',
    details: {
      turnaround: '45 - 60 phút lấy ngay tại phòng hoặc quán cà phê',
      revisions: 'Bảo hành phần mềm & hỗ trợ UltraViewer miễn phí 1 tháng',
      deliveryFormat: 'Trực tiếp tại khu vực Bách - Kinh - Xây'
    },
    createdAt: '2026-12-13T13:10:00.000Z'
  },
  {
    id: 'prod-62',
    title: 'Thiết kế Slide thuyết trình tiểu luận, Pitching CLB & Poster sự kiện chuẩn Canva/PPT',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 90000,
    oldPrice: 160000,
    school: 'THPT Tùng Thiện',
    location: 'Online toàn quốc / Giao file Google Drive',
    condition: 'Bàn giao trong 24 giờ',
    sellerName: 'Nguyễn Minh Quân',
    sellerId: 'u-demo-thpt',
    verifiedSeller: true,
    featured: true,
    sold: 23,
    stock: null,
    image: '/products/prod-56.jpg',
    description: 'Nhận thiết kế slide PowerPoint / Canva tối giản, có animation mượt, infographic trực quan cho bài thuyết trình môn học, dự án khởi nghiệp HSSV hoặc poster truyền thông CLB. Gửi kèm file gốc chỉnh sửa thoải mái.',
    details: {
      turnaround: '12 - 24 giờ tùy số lượng slide',
      revisions: 'Chỉnh sửa không giới hạn đến khi thuyết trình',
      deliveryFormat: 'File .PPTX + link Canva editable qua Drive'
    },
    createdAt: '2026-12-13T13:20:00.000Z'
  },
  {
    id: 'prod-63',
    title: 'Nhận lắp ráp, kẻ line & sơn chi tiết mô hình Gunpla HG/RG/MG theo yêu cầu',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 150000,
    oldPrice: 250000,
    school: 'THPT Tùng Thiện',
    location: 'Cổng trường THPT Tùng Thiện / Bọc chống sốc kỹ',
    condition: 'Hoàn thiện 2 - 4 ngày',
    sellerName: 'Nguyễn Minh Quân',
    sellerId: 'u-demo-thpt',
    verifiedSeller: true,
    featured: false,
    sold: 11,
    stock: null,
    image: '/products/prod-11.jpg',
    description: 'Nhận bấm part bằng kìm 2 lưỡi chuyên dụng không để lại vết trắng, chà nhám mịn, kẻ lằn chìm panel line, dán decal nước và phủ mờ topcoat cho các bạn bận ôn thi chưa có thời gian ráp kit.',
    details: {
      turnaround: '2 - 4 ngày tùy cấp độ HG/RG/MG',
      revisions: 'Gửi ảnh tiến độ từng phần trước khi giao',
      deliveryFormat: 'Giao tận tay tại trường hoặc đóng hộp xốp chống va đập'
    },
    createdAt: '2026-12-13T13:30:00.000Z'
  },
  {
    id: 'prod-64',
    title: 'Bó hoa len hướng dương & tulip đan tay tặng lễ tốt nghiệp, sinh nhật bạn bè',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 135000,
    oldPrice: 210000,
    school: 'ĐH Ngoại thương (FTU)',
    location: 'Cổng Chùa Láng / Giao nội thành Hà Nội',
    condition: 'Làm thủ công mới 100%',
    sellerName: 'Phạm Khánh Linh',
    sellerId: 'u-sv-ftu',
    verifiedSeller: true,
    featured: true,
    sold: 31,
    stock: 6,
    image: '/products/prod-21.jpg',
    description: 'Hoa len milk cotton 125g sợi mềm mịn, phối giấy gói Hàn Quốc kèm thiệp viết tay miễn phí. Giữ được mãi không héo, cực hợp tặng lễ tri ân, kỷ yếu hoặc sinh nhật bạn cùng lớp.',
    details: {
      leadTime: 'Có sẵn mẫu 3-5 bông hoặc đặt phối màu 1 ngày',
      customizable: 'Tùy chọn màu giấy gói và thiệp chúc mừng miễn phí',
      material: 'Len Milk Cotton 5 sợi + kẽm cành bọc len'
    },
    createdAt: '2026-12-13T13:40:00.000Z'
  },
  {
    id: 'prod-65',
    title: 'Móc khóa len móc tay hình gấu đội mũ tốt nghiệp & sticker tên lớp theo yêu cầu',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 45000,
    oldPrice: 75000,
    school: 'THPT Yên Hòa',
    location: 'Cổng trường THPT Yên Hòa / Cầu Giấy',
    condition: 'Đan tay tỉ mỉ từng mũi',
    sellerName: 'Nguyễn Thảo Vy',
    sellerId: 'u-hs-yh',
    verifiedSeller: true,
    featured: false,
    sold: 42,
    stock: 15,
    image: '/products/prod-22.jpg',
    description: 'Móc khóa len amigurumi nhỏ xinh gắn khoen inox chắc chắn treo balo, chìa khóa phòng trọ hoặc xe đạp điện. Nhận làm số lượng lớn làm quà lưu niệm cho cả lớp hoặc CLB.',
    details: {
      leadTime: '1 - 2 ngày (giảm 10% khi đặt từ 5 chiếc)',
      customizable: 'Chọn màu mũ, màu áo và thêu chữ cái đầu tên',
      material: 'Len cotton Việt Nam + bông gòn bi Hàn Quốc'
    },
    createdAt: '2026-12-13T13:50:00.000Z'
  },
  {
    id: 'prod-66',
    title: 'Chụp ảnh kỷ yếu mini & chỉnh màu Lightroom trọn bộ 50 ảnh trong khuôn viên trường',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 250000,
    oldPrice: 450000,
    school: 'ĐHQG Hà Nội',
    location: 'Khuôn viên ĐHQG Xuân Thủy / Hồ Gươm',
    condition: 'Trả ảnh gốc + 50 ảnh retouch trong 48h',
    sellerName: 'Lê Hoàng Nam',
    sellerId: 'u-sv-qghn',
    verifiedSeller: true,
    featured: true,
    sold: 14,
    stock: null,
    image: '/products/prod-35.jpg',
    description: 'Nhận chụp ảnh chân dung cá nhân, nhóm bạn thân 2-4 người, ảnh profile LinkedIn/CV bằng máy ảnh mirrorless ống kính khẩu lớn. Hỗ trợ hướng dẫn tạo dáng tự nhiên, trả toàn bộ file gốc ngay sau buổi chụp.',
    details: {
      turnaround: '48 giờ trả full bộ ảnh chỉnh màu qua Google Drive',
      revisions: 'Chỉnh lại tone màu theo yêu cầu 2 lần',
      deliveryFormat: 'Link Google Drive chất lượng cao không nén'
    },
    createdAt: '2026-12-13T14:00:00.000Z'
  },
  {
    id: 'prod-67',
    title: 'Combo giáo trình Giải tích 1, Đại số tuyến tính & Vật lý đại cương Bách Khoa',
    category: 'Sách & Dụng cụ học tập',
    type: '2hand',
    price: 85000,
    oldPrice: 195000,
    school: 'ĐH Bách Khoa Hà Nội',
    location: 'Thư viện Tạ Quang Bửu / Cổng Parabol',
    condition: 'Đã bán hết - Sách sạch có note công thức',
    sellerName: 'Trần Đăng Khoa',
    sellerId: 'u-demo-uni',
    verifiedSeller: true,
    featured: false,
    sold: 9,
    stock: 0,
    image: '/products/prod-27.jpg',
    description: 'Trọn bộ 4 cuốn giáo trình và sách bài tập đại cương năm nhất HUST kèm tập đề cương ôn thi giữa kỳ, cuối kỳ có lời giải chi tiết viết tay cực dễ hiểu.',
    details: {
      usageDuration: 'Dùng xong kỳ 1 năm nhất',
      warrantyNote: 'Đã pass cho tân sinh viên K70'
    },
    createdAt: '2026-12-10T09:00:00.000Z'
  },
  {
    id: 'prod-68',
    title: 'Đèn bàn học chống cận cảm ứng 3 chế độ sáng kèm cổng sạc USB (Đã pass)',
    category: 'Đồ gia dụng KTX',
    type: '2hand',
    price: 110000,
    oldPrice: 240000,
    school: 'THPT Tùng Thiện',
    location: 'Cổng trường THPT Tùng Thiện',
    condition: 'Đã bán hết - Đèn sáng dịu không nhấp nháy',
    sellerName: 'Nguyễn Minh Quân',
    sellerId: 'u-demo-thpt',
    verifiedSeller: true,
    featured: false,
    sold: 4,
    stock: 0,
    image: '/products/prod-57.jpg',
    description: 'Đèn LED để bàn gập gọn màu trắng, chỉnh được ánh sáng trắng/vàng/trung tính và tăng giảm độ sáng cảm ứng. Tích hợp khay cắm bút và giá đỡ điện thoại tiện lợi.',
    details: {
      usageDuration: 'Đã dùng 6 tháng',
      warrantyNote: 'Đã giao dịch hoàn tất qua KnosPay'
    },
    createdAt: '2026-12-10T10:30:00.000Z'
  },
  {
    id: 'prod-69',
    title: 'Balo laptop chống nước 15.6 inch ngăn chống sốc dày dặn cho sinh viên',
    category: 'Sách & Dụng cụ học tập',
    type: '2hand',
    price: 140000,
    oldPrice: 320000,
    school: 'THPT Tùng Thiện',
    location: 'Cổng trường THPT Tùng Thiện / Sơn Tây',
    condition: 'Đã bán hết - Khóa kéo YKK bền bỉ',
    sellerName: 'Nguyễn Minh Quân',
    sellerId: 'u-demo-thpt',
    verifiedSeller: true,
    featured: false,
    sold: 3,
    stock: 0,
    image: '/products/prod-02.jpg',
    description: 'Balo vải Oxford trượt nước màu đen tối giản, đệm lưng thoáng khí và ngăn riêng đựng laptop 15.6 inch cùng sách vở khổ A4. Đổi sang balo du lịch lớn hơn nên nhượng lại.',
    details: {
      usageDuration: 'Đã dùng 1 học kỳ',
      warrantyNote: 'Đã bàn giao trực tiếp tại cổng trường'
    },
    createdAt: '2026-12-10T14:00:00.000Z'
  },
  {
    id: 'prod-70',
    title: 'Kệ sách gỗ để bàn lắp ghép 4 tầng màu trắng kem decor góc học tập KTX',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 125000,
    oldPrice: 220000,
    school: 'ĐH Bách Khoa Hà Nội',
    location: 'KTX Bách Khoa / Cổng Parabol',
    condition: 'Gỗ MDF phủ melamine chống ẩm mới 100%',
    sellerName: 'Trần Đăng Khoa',
    sellerId: 'u-demo-uni',
    verifiedSeller: true,
    featured: false,
    sold: 16,
    stock: 4,
    image: '/products/prod-57.jpg',
    description: 'Kệ sách mini để bàn học tự lắp ghép kèm đầy đủ ốc vít và tua-vít nhỏ, chia nhiều ngăn để giáo trình, hộp bút, mô hình và chậu cây mini gọn gàng.',
    details: {
      leadTime: 'Có sẵn hàng tại KTX Bách Khoa',
      customizable: 'Có 2 màu trắng kem và vân gỗ sồi sáng',
      material: 'Gỗ công nghiệp MDF lõi xanh chống ẩm dày 12mm'
    },
    createdAt: '2026-12-13T14:15:00.000Z'
  },
  {
    id: 'prod-71',
    title: 'Luyện giao tiếp Tiếng Anh & sửa CV thực tập / học bổng 1-1 cho sinh viên năm 1-3',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 100000,
    oldPrice: 200000,
    school: 'ĐH Hà Nội (HANU)',
    location: 'Thư viện HANU / Zoom / Google Meet',
    condition: 'IELTS 8.0 - Sửa CV chi tiết từng dòng',
    sellerName: 'Ngô Tuấn Kiệt',
    sellerId: 'u-sv-hanu',
    verifiedSeller: true,
    featured: true,
    sold: 18,
    stock: null,
    image: '/products/prod-40.jpg',
    description: 'Sinh viên năm cuối Ngôn ngữ Anh HANU nhận review, viết lại CV tiếng Anh chuẩn ATS ứng tuyển thực tập/CLB quốc tế và luyện phản xạ Speaking 1-1 theo chủ đề học đường.',
    details: {
      turnaround: 'Trả bản sửa CV trong 24h hoặc luyện nói 60 phút/buổi',
      revisions: 'Sửa lại CV 2 vòng sau khi nhận feedback',
      deliveryFormat: 'File Google Docs comment chi tiết + Meet'
    },
    createdAt: '2026-12-13T14:25:00.000Z'
  },
  {
    id: 'prod-72',
    title: 'Bảng vẽ điện tử Wacom One CTL-472 kèm bút cảm ứng & ngòi dự phòng (Đã pass)',
    category: 'Máy tính & Phụ kiện',
    type: '2hand',
    price: 590000,
    oldPrice: 1150000,
    school: 'ĐH Bách Khoa Hà Nội',
    location: 'Cổng Trần Đại Nghĩa / KTX Bách Khoa',
    condition: 'Đã bán hết - Mặt bảng ít xước, đủ hộp',
    sellerName: 'Trần Đăng Khoa',
    sellerId: 'u-demo-uni',
    verifiedSeller: true,
    featured: false,
    sold: 2,
    stock: 0,
    image: '/products/prod-24.jpg',
    description: 'Bảng vẽ Wacom CTL-472 siêu nhẹ dùng để viết bảng online khi dạy gia sư, ghi chú OneNote hoặc vẽ minh họa đồ án. Đầy đủ cáp micro-USB, bút không cần sạc pin và 3 ngòi dự phòng.',
    details: {
      usageDuration: 'Đã dùng dạy gia sư 1 kỳ',
      warrantyNote: 'Đã giao dịch hoàn tất qua KnosPay'
    },
    createdAt: '2026-12-11T08:30:00.000Z'
  }
];

const allListings = [...baseListings, ...EXTRA_LISTINGS];
const listingById = new Map(allListings.map((l) => [l.id, l]));
const userById = new Map(EXTRA_USERS.map((u) => [u.id, u]));

function buildVietQr(amount, orderCode, isEscrow) {
  const accName = encodeURIComponent(isEscrow ? 'KNOSPAY ESCROW UNICO' : 'NGUOI BAN UNICO');
  const info = encodeURIComponent(`UNICO ${orderCode}`);
  return `https://img.vietqr.io/image/MB-0987654321-compact2.png?amount=${amount}&addInfo=${info}&accountName=${accName}`;
}

function makeOrder({
  id,
  orderCode,
  itemSpecs,
  buyerId,
  paymentMode = 'knospay_escrow',
  paymentMethod = 'VietQR',
  status = 'completed',
  pickupNote = '',
  orderRequirement = '',
  desiredDeadline = '',
  disputeReason = '',
  disputeResolution = null,
  resolutionNote = '',
  reviewedItemIds = [],
  createdAt,
  timelineSteps = []
}) {
  const buyer = userById.get(buyerId) || {
    id: 'guest',
    name: 'Khách vãng lai UniCo',
    school: 'Chưa xác thực trường',
    verified: false
  };

  const items = itemSpecs.map((spec) => {
    const lst = listingById.get(spec.id);
    if (!lst) throw new Error(`Không tìm thấy sản phẩm ${spec.id}`);
    return {
      id: lst.id,
      title: lst.title,
      type: lst.type,
      price: lst.price,
      school: lst.school,
      sellerId: lst.sellerId,
      sellerName: lst.sellerName,
      image: lst.image,
      qty: spec.qty || 1
    };
  });

  const sellerIds = Array.from(new Set(items.map((i) => i.sellerId)));
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const isEscrow = paymentMode === 'knospay_escrow';
  const knosPayFee = isEscrow ? Math.max(2000, Math.round((subtotal * 0.05) / 1000) * 1000) : 0;
  const totalAmount = subtotal + knosPayFee;

  let escrowStatus = 'none';
  if (isEscrow) {
    if (status === 'awaiting_payment') escrowStatus = 'awaiting_deposit';
    else if (status === 'escrow_holding') escrowStatus = 'holding';
    else if (status === 'delivered') escrowStatus = 'delivered';
    else if (status === 'completed') escrowStatus = 'released';
    else if (status === 'disputed') escrowStatus = 'disputed';
    else if (status === 'cancelled') escrowStatus = timelineSteps.some((s) => s.status === 'escrow_holding') ? 'refunded' : 'none';
  }

  const paidStep = timelineSteps.find((s) => s.status === 'escrow_holding' || s.status === 'paid');
  const completedStep = timelineSteps.find((s) => s.status === 'completed');
  const disputedStep = timelineSteps.find((s) => s.status === 'disputed');
  const lastStep = timelineSteps[timelineSteps.length - 1];

  const paymentPayload =
    paymentMethod === 'VietQR'
      ? {
          provider: 'VietQR',
          qrUrl: buildVietQr(totalAmount, orderCode, isEscrow),
          transferContent: `${isEscrow ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
        }
      : paymentMethod === 'MoMo'
        ? {
            provider: 'MoMo',
            deeplinkHint: `momo://app?amount=${totalAmount}&note=${isEscrow ? 'KNOSPAY' : 'UNICO'}-${orderCode}`,
            transferContent: `${isEscrow ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
          }
        : paymentMethod === 'ZaloPay'
          ? {
              provider: 'ZaloPay',
              deeplinkHint: `zalopay://app?amount=${totalAmount}&note=${isEscrow ? 'KNOSPAY' : 'UNICO'}-${orderCode}`,
              transferContent: `${isEscrow ? 'KNOSPAY' : 'UNICO'} ${orderCode}`
            }
          : {
              provider: 'Campus COD',
              pickupNote: pickupNote || 'Giao trực tiếp tại cổng trường / KTX (0đ ship)',
              transferContent: orderCode
            };

  return {
    id,
    orderCode,
    items,
    sellerIds,
    subtotal,
    knosPayFee,
    totalAmount,
    paymentMode,
    escrowStatus,
    paymentMethod,
    paymentPayload,
    buyerId: buyer.id,
    buyerName: buyer.name,
    buyerSchool: buyer.school,
    buyerVerified: Boolean(buyer.verified),
    pickupNote,
    orderRequirement,
    desiredDeadline,
    status,
    disputeReason,
    disputeResolution,
    resolutionNote,
    soldCounted: status === 'completed',
    stockRestored: status === 'cancelled',
    reviewed: reviewedItemIds.length > 0 && items.every((it) => reviewedItemIds.includes(it.id)),
    reviewedItemIds,
    statusHistory: timelineSteps,
    paidAt: paidStep ? paidStep.at : null,
    releasedAt: isEscrow && completedStep ? completedStep.at : null,
    disputedAt: disputedStep ? disputedStep.at : null,
    updatedAt: lastStep ? lastStep.at : createdAt,
    createdAt
  };
}

const ORDERS = [
  makeOrder({
    id: 'ord-1001',
    orderCode: 'UC482910',
    itemSpecs: [{ id: 'prod-4', qty: 1 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Hẹn test âm thanh tại Cổng Parabol Bách Khoa lúc 17h15',
    reviewedItemIds: ['prod-4'],
    createdAt: '2026-12-08T09:10:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-08T09:10:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-08T09:14:00.000Z', note: 'KnosPay đã nhận và giữ tiền trung gian' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-08T17:25:00.000Z', note: 'Đã bàn giao tai nghe & DAC tại cổng Parabol' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-09T10:00:00.000Z', note: 'Người mua xác nhận chất lượng & giải ngân KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-1002',
    orderCode: 'UC519304',
    itemSpecs: [{ id: 'prod-60', qty: 2 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'MoMo',
    status: 'completed',
    orderRequirement: 'Ôn chuyên đề Hàm số mũ - Logarit và Dao động cơ',
    desiredDeadline: 'Tối thứ 4 & thứ 6 tuần này',
    reviewedItemIds: ['prod-60'],
    createdAt: '2026-12-09T14:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-09T14:00:00.000Z', note: 'Tạo đơn dịch vụ gia sư qua KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-09T14:03:00.000Z', note: 'KnosPay giữ phí 2 buổi học' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-11T21:10:00.000Z', note: 'Hoàn thành đủ 2 buổi kèm 1-1 & gửi file lời giải' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T21:30:00.000Z', note: 'Xác nhận hài lòng & giải ngân' }
    ]
  }),
  makeOrder({
    id: 'ord-1003',
    orderCode: 'UC603812',
    itemSpecs: [{ id: 'prod-24', qty: 1 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'delivered',
    pickupNote: 'Nhờ anh gửi ship nội thành hoặc hẹn cuối tuần ở Cầu Giấy',
    createdAt: '2026-12-13T15:20:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-13T15:20:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-13T15:24:00.000Z', note: 'KnosPay đã giữ tiền trung gian' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-14T16:40:00.000Z', note: 'Người bán đã giao bàn phím & phụ kiện keycap' }
    ]
  }),
  makeOrder({
    id: 'ord-1004',
    orderCode: 'UC714209',
    itemSpecs: [{ id: 'prod-64', qty: 1 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'ZaloPay',
    status: 'escrow_holding',
    orderRequirement: 'Gói giấy kraft nâu + viết thiệp "Chúc mừng tốt nghiệp 12A1"',
    desiredDeadline: 'Trước sáng 16/12',
    createdAt: '2026-12-14T08:15:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T08:15:00.000Z', note: 'Đặt làm hoa len thủ công qua KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-14T08:18:00.000Z', note: 'KnosPay đang giữ tiền chờ shop hoàn thiện bó hoa' }
    ]
  }),
  makeOrder({
    id: 'ord-1005',
    orderCode: 'UC792451',
    itemSpecs: [{ id: 'prod-7', qty: 1 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'awaiting_payment',
    pickupNote: 'Chiều mai tan học qua Thư viện ĐHQG nhận trực tiếp',
    createdAt: '2026-12-14T20:10:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T20:10:00.000Z', note: 'Đã giữ chỗ sản phẩm, chờ chuyển khoản KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-1006',
    orderCode: 'UC835190',
    itemSpecs: [{ id: 'prod-19', qty: 2 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'direct',
    paymentMethod: 'Campus COD',
    status: 'confirmed_pickup',
    pickupNote: 'Giao trực tiếp cổng Xuân Thủy lúc 12h trưa',
    createdAt: '2026-12-14T11:05:00.000Z',
    timelineSteps: [
      { status: 'confirmed_pickup', actorRole: 'buyer', at: '2026-12-14T11:05:00.000Z', note: 'Đặt đơn thanh toán trực tiếp khi nhận tại trường' }
    ]
  }),
  makeOrder({
    id: 'ord-1007',
    orderCode: 'UC390124',
    itemSpecs: [{ id: 'prod-36', qty: 1 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'disputed',
    pickupNote: 'Kiểm tra máy phụ iPhone 6s Plus',
    disputeReason: 'Pin máy tụt nhanh hơn mô tả (còn 71% dung lượng tối đa), đề nghị giảm thêm 100k hoặc hoàn tiền qua KnosPay.',
    createdAt: '2026-12-12T10:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-12T10:00:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-12T10:05:00.000Z', note: 'KnosPay giữ tiền trung gian' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-13T16:00:00.000Z', note: 'Đã giao máy cho người mua' },
      { status: 'disputed', actorRole: 'buyer', at: '2026-12-13T19:30:00.000Z', note: 'Pin máy tụt nhanh hơn mô tả (còn 71% dung lượng tối đa), đề nghị giảm thêm 100k hoặc hoàn tiền qua KnosPay.' }
    ]
  }),
  makeOrder({
    id: 'ord-1008',
    orderCode: 'UC294811',
    itemSpecs: [{ id: 'prod-48', qty: 1 }],
    buyerId: 'u-demo-thpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'MoMo',
    status: 'cancelled',
    pickupNote: 'Thử size 41 nhưng hơi kích mũi chân nên hủy đơn hoàn tiền',
    createdAt: '2026-12-07T16:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-07T16:00:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-07T16:02:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'cancelled', actorRole: 'arbiter', at: '2026-12-08T11:00:00.000Z', note: 'Hai bên đồng thuận hủy do không vừa size, KnosPay hoàn 100% tiền' }
    ]
  }),
  makeOrder({
    id: 'ord-2001',
    orderCode: 'UC550192',
    itemSpecs: [{ id: 'prod-10', qty: 1 }],
    buyerId: 'u-demo-uni',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Bọc xốp kỹ giúp mình để trưng góc bàn KTX Bách Khoa',
    reviewedItemIds: ['prod-10'],
    createdAt: '2026-12-08T13:20:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-08T13:20:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-08T13:22:00.000Z', note: 'KnosPay đã giữ tiền trung gian' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-09T15:40:00.000Z', note: 'Đã giao mô hình nguyên vẹn kèm đủ vũ khí' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-09T18:10:00.000Z', note: 'Đã nhận hàng đẹp, giải ngân KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-2002',
    orderCode: 'UC661204',
    itemSpecs: [{ id: 'prod-62', qty: 1 }],
    buyerId: 'u-demo-uni',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'MoMo',
    status: 'completed',
    orderRequirement: 'Thiết kế 18 slide bảo vệ đồ án Thiết kế hệ thống nhúng tông xanh navy tối giản',
    desiredDeadline: '20h tối 11/12',
    reviewedItemIds: ['prod-62'],
    createdAt: '2026-12-10T10:15:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-10T10:15:00.000Z', note: 'Đặt dịch vụ thiết kế slide' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-10T10:17:00.000Z', note: 'KnosPay giữ tiền trung gian' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-11T17:50:00.000Z', note: 'Đã gửi link Canva + file PPTX hoàn chỉnh' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T19:00:00.000Z', note: 'Slide chuẩn đẹp, giải ngân ngay cho Quân' }
    ]
  }),
  makeOrder({
    id: 'ord-2003',
    orderCode: 'UC774821',
    itemSpecs: [{ id: 'prod-35', qty: 1 }],
    buyerId: 'u-demo-uni',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'delivered',
    pickupNote: 'Mượn quay video giới thiệu CLB Robocon HUST',
    createdAt: '2026-12-13T10:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-13T10:00:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-13T10:04:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-14T14:20:00.000Z', note: 'Đã bàn giao fullbox gimbal + tripod mini' }
    ]
  }),
  makeOrder({
    id: 'ord-2004',
    orderCode: 'UC889103',
    itemSpecs: [{ id: 'prod-71', qty: 1 }],
    buyerId: 'u-demo-uni',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'ZaloPay',
    status: 'escrow_holding',
    orderRequirement: 'Review CV tiếng Anh ứng tuyển vị trí Embedded Firmware Intern',
    desiredDeadline: 'Tối 15/12',
    createdAt: '2026-12-14T15:30:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T15:30:00.000Z', note: 'Tạo đơn dịch vụ sửa CV' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-14T15:32:00.000Z', note: 'KnosPay đang giữ tiền chờ nhận file sửa CV' }
    ]
  }),
  makeOrder({
    id: 'ord-2005',
    orderCode: 'UC902341',
    itemSpecs: [{ id: 'prod-28', qty: 1 }],
    buyerId: 'u-demo-uni',
    paymentMode: 'direct',
    paymentMethod: 'VietQR',
    status: 'paid',
    pickupNote: 'Nhờ bạn gửi qua khu Bách Khoa hoặc hẹn cuối tuần',
    createdAt: '2026-12-14T17:10:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T17:10:00.000Z', note: 'Tạo đơn thanh toán trực tiếp' },
      { status: 'paid', actorRole: 'buyer', at: '2026-12-14T17:12:00.000Z', note: 'Đã chuyển khoản trực tiếp VietQR' }
    ]
  }),
  makeOrder({
    id: 'ord-2006',
    orderCode: 'UC915678',
    itemSpecs: [{ id: 'prod-66', qty: 1 }],
    buyerId: 'u-demo-uni',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'awaiting_payment',
    pickupNote: 'Chụp chiều thứ 7 tại quảng trường C1 Bách Khoa',
    createdAt: '2026-12-14T21:05:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T21:05:00.000Z', note: 'Tạo đơn đặt lịch chụp ảnh, chờ nạp KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-3001',
    orderCode: 'UC311045',
    itemSpecs: [{ id: 'prod-11', qty: 1 }],
    buyerId: 'u-hs-cva',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Giao tại cổng trường Chu Văn An giờ tan tầm',
    reviewedItemIds: ['prod-11'],
    createdAt: '2026-12-07T08:30:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-07T08:30:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-07T08:33:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-07T17:10:00.000Z', note: 'Đã giao hộp kit nguyên seal runner' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-07T18:00:00.000Z', note: 'Đủ runner, hộp vuông đẹp, giải ngân KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-3002',
    orderCode: 'UC329810',
    itemSpecs: [{ id: 'prod-43', qty: 1 }],
    buyerId: 'u-hs-yh',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Test camera và pin tại cổng THPT Yên Hòa',
    reviewedItemIds: ['prod-43'],
    createdAt: '2026-12-09T11:20:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-09T11:20:00.000Z', note: 'Tạo đơn bảo vệ KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-09T11:25:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-10T16:30:00.000Z', note: 'Đã bàn giao máy kèm sạc nhanh và ốp lưng' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T09:15:00.000Z', note: 'Máy chụp nét, pin khỏe, xác nhận giải ngân' }
    ]
  }),
  makeOrder({
    id: 'ord-3003',
    orderCode: 'UC348120',
    itemSpecs: [{ id: 'prod-8', qty: 1 }],
    buyerId: 'u-sv-qghn',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'MoMo',
    status: 'completed',
    pickupNote: 'Giao tại cổng Xuân Thủy',
    reviewedItemIds: ['prod-8'],
    createdAt: '2026-12-10T15:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-10T15:00:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-10T15:02:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-11T14:00:00.000Z', note: 'Đã giao nguyên khay mút & dây rời' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T16:20:00.000Z', note: 'Tai nghe đẹp như mới, giải ngân KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-3004',
    orderCode: 'UC359012',
    itemSpecs: [{ id: 'prod-68', qty: 1 }, { id: 'prod-69', qty: 1 }],
    buyerId: 'u-hs-cva',
    paymentMode: 'direct',
    paymentMethod: 'Campus COD',
    status: 'completed',
    pickupNote: 'Nhận trực tiếp cuối tuần',
    reviewedItemIds: ['prod-68', 'prod-69'],
    createdAt: '2026-12-11T09:00:00.000Z',
    timelineSteps: [
      { status: 'confirmed_pickup', actorRole: 'buyer', at: '2026-12-11T09:00:00.000Z', note: 'Hẹn nhận tại trường' },
      { status: 'paid', actorRole: 'buyer', at: '2026-12-11T16:00:00.000Z', note: 'Thanh toán trực tiếp khi kiểm tra đồ' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T16:05:00.000Z', note: 'Hoàn tất giao dịch' }
    ]
  }),
  makeOrder({
    id: 'ord-3005',
    orderCode: 'UC367441',
    itemSpecs: [{ id: 'prod-27', qty: 1 }],
    buyerId: 'u-sv-ftu',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'escrow_holding',
    pickupNote: 'Chiều mai mình qua lấy cho em trai ôn thi',
    createdAt: '2026-12-14T13:10:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T13:10:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-14T13:12:00.000Z', note: 'KnosPay đang giữ tiền chờ bàn giao' }
    ]
  }),
  makeOrder({
    id: 'ord-3006',
    orderCode: 'UC378902',
    itemSpecs: [{ id: 'prod-63', qty: 1 }],
    buyerId: 'u-sv-fpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'MoMo',
    status: 'delivered',
    orderRequirement: 'Ráp kit RG Wing Zero EW, kẻ line đen + xám và phủ topcoat mờ',
    createdAt: '2026-12-12T18:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-12T18:00:00.000Z', note: 'Đặt dịch vụ ráp kit' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-12T18:03:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-14T17:30:00.000Z', note: 'Đã hoàn thiện và đóng hộp xốp gửi giao' }
    ]
  }),
  makeOrder({
    id: 'ord-3007',
    orderCode: 'UC389011',
    itemSpecs: [{ id: 'prod-45', qty: 1 }],
    buyerId: 'u-sv-utc',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'disputed',
    pickupNote: 'Nhận tại Cầu Giấy',
    disputeReason: 'Núm hẹn giờ hơi kẹt ở nấc 10 phút, nhờ Trọng tài KnosPay hỗ trợ đối chiếu.',
    createdAt: '2026-12-13T09:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-13T09:00:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-13T09:05:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-13T18:00:00.000Z', note: 'Đã bàn giao nồi chiên' },
      { status: 'disputed', actorRole: 'buyer', at: '2026-12-14T08:45:00.000Z', note: 'Núm hẹn giờ hơi kẹt ở nấc 10 phút, nhờ Trọng tài KnosPay hỗ trợ đối chiếu.' }
    ]
  }),
  makeOrder({
    id: 'ord-4001',
    orderCode: 'UC410922',
    itemSpecs: [{ id: 'prod-56', qty: 1 }],
    buyerId: 'u-sv-neu',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Check iCloud và pin tại cổng Trần Đại Nghĩa',
    reviewedItemIds: ['prod-56'],
    createdAt: '2026-12-08T10:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-08T10:00:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-08T10:04:00.000Z', note: 'KnosPay giữ tiền trung gian' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-08T16:15:00.000Z', note: 'Đã giao iPad + chuột Bluetooth không dây' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-09T12:00:00.000Z', note: 'iPad sạch iCloud, pin trâu, giải ngân ngay' }
    ]
  }),
  makeOrder({
    id: 'ord-4002',
    orderCode: 'UC425819',
    itemSpecs: [{ id: 'prod-38', qty: 1 }],
    buyerId: 'u-sv-hlu',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Thuê xe ba gác chở từ KTX Bách Khoa sang Nguyễn Chí Thanh',
    reviewedItemIds: ['prod-38'],
    createdAt: '2026-12-09T09:30:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-09T09:30:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-09T09:35:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-09T17:45:00.000Z', note: 'Đã hỗ trợ khiêng tủ lên xe ba gác' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-10T10:20:00.000Z', note: 'Tủ chạy êm, làm đá cực nhanh, giải ngân KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-4003',
    orderCode: 'UC438710',
    itemSpecs: [{ id: 'prod-61', qty: 1 }],
    buyerId: 'u-sv-ftu',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'MoMo',
    status: 'completed',
    orderRequirement: 'Cài Win 11, Office 365 và tra keo tản nhiệt cho Dell XPS 13',
    reviewedItemIds: ['prod-61'],
    createdAt: '2026-12-11T13:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-11T13:00:00.000Z', note: 'Đặt dịch vụ sửa laptop' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-11T13:02:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-11T15:30:00.000Z', note: 'Đã vệ sinh quạt & cài đủ bộ phần mềm' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T16:00:00.000Z', note: 'Máy mát hẳn, chạy mượt, 5 sao!' }
    ]
  }),
  makeOrder({
    id: 'ord-4004',
    orderCode: 'UC449023',
    itemSpecs: [{ id: 'prod-1', qty: 1 }, { id: 'prod-5', qty: 1 }],
    buyerId: 'u-sv-ptit',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'escrow_holding',
    pickupNote: 'Chiều mai qua cổng Parabol lấy cả 2 món',
    createdAt: '2026-12-14T14:10:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-14T14:10:00.000Z', note: 'Tạo đơn gộp 2 sản phẩm' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-14T14:13:00.000Z', note: 'KnosPay đang giữ tiền chờ nhận hàng' }
    ]
  }),
  makeOrder({
    id: 'ord-4005',
    orderCode: 'UC456712',
    itemSpecs: [{ id: 'prod-25', qty: 1 }],
    buyerId: 'u-sv-fpt',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'ZaloPay',
    status: 'delivered',
    pickupNote: 'Nhờ bạn gửi ViettelPost lên Hòa Lạc',
    createdAt: '2026-12-13T11:15:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-13T11:15:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-13T11:18:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-14T10:30:00.000Z', note: 'Đã gửi bưu cục & nhắn mã vận đơn' }
    ]
  }),
  makeOrder({
    id: 'ord-4006',
    orderCode: 'UC468109',
    itemSpecs: [{ id: 'prod-70', qty: 2 }],
    buyerId: 'u-sv-qghn',
    paymentMode: 'direct',
    paymentMethod: 'Campus COD',
    status: 'confirmed_pickup',
    pickupNote: 'Tối nay qua KTX Bách Khoa lấy 2 bộ',
    createdAt: '2026-12-14T18:20:00.000Z',
    timelineSteps: [
      { status: 'confirmed_pickup', actorRole: 'buyer', at: '2026-12-14T18:20:00.000Z', note: 'Hẹn lấy trực tiếp tại KTX Bách Khoa' }
    ]
  }),
  makeOrder({
    id: 'ord-4007',
    orderCode: 'UC471299',
    itemSpecs: [{ id: 'prod-72', qty: 1 }],
    buyerId: 'u-hs-yh',
    paymentMode: 'knospay_escrow',
    paymentMethod: 'VietQR',
    status: 'completed',
    pickupNote: 'Giao tại cổng THPT Yên Hòa',
    reviewedItemIds: ['prod-72'],
    createdAt: '2026-12-11T10:00:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-11T10:00:00.000Z', note: 'Tạo đơn KnosPay' },
      { status: 'escrow_holding', actorRole: 'buyer', at: '2026-12-11T10:03:00.000Z', note: 'KnosPay giữ tiền' },
      { status: 'delivered', actorRole: 'seller', at: '2026-12-11T17:15:00.000Z', note: 'Đã giao bảng vẽ Wacom + 3 ngòi dự phòng' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-11T20:00:00.000Z', note: 'Vẽ cực nhạy, giải ngân KnosPay' }
    ]
  }),
  makeOrder({
    id: 'ord-4008',
    orderCode: 'UC489310',
    itemSpecs: [{ id: 'prod-67', qty: 1 }],
    buyerId: 'u-sv-utc',
    paymentMode: 'direct',
    paymentMethod: 'MoMo',
    status: 'completed',
    pickupNote: 'Lấy tại cổng Giải Phóng',
    reviewedItemIds: ['prod-67'],
    createdAt: '2026-12-10T11:30:00.000Z',
    timelineSteps: [
      { status: 'awaiting_payment', actorRole: 'buyer', at: '2026-12-10T11:30:00.000Z', note: 'Tạo đơn thanh toán trực tiếp' },
      { status: 'paid', actorRole: 'buyer', at: '2026-12-10T11:32:00.000Z', note: 'Đã chuyển khoản MoMo' },
      { status: 'completed', actorRole: 'buyer', at: '2026-12-10T15:10:00.000Z', note: 'Đã nhận đủ 4 cuốn giáo trình & tập đề cương' }
    ]
  })
];

const FAVORITE_IDS_BY_USER = {
  'u-demo-thpt': [
    'prod-1',
    'prod-4',
    'prod-6',
    'prod-7',
    'prod-15',
    'prod-16',
    'prod-24',
    'prod-25',
    'prod-28',
    'prod-34',
    'prod-40',
    'prod-48',
    'prod-49',
    'prod-51',
    'prod-56',
    'prod-60',
    'prod-64',
    'prod-66'
  ],
  'u-demo-uni': [
    'prod-2',
    'prod-8',
    'prod-10',
    'prod-11',
    'prod-17',
    'prod-21',
    'prod-22',
    'prod-27',
    'prod-35',
    'prod-43',
    'prod-45',
    'prod-46',
    'prod-52',
    'prod-55',
    'prod-57',
    'prod-62',
    'prod-63',
    'prod-64',
    'prod-65',
    'prod-71'
  ],
  guest: [
    'prod-1',
    'prod-2',
    'prod-5',
    'prod-19',
    'prod-22',
    'prod-62',
    'prod-64',
    'prod-65'
  ]
};

const nextDb = {
  users: EXTRA_USERS,
  listings: allListings,
  orders: ORDERS,
  messages: rawDb.messages || [],
  reviews: rawDb.reviews || [],
  favoriteIdsByUser: FAVORITE_IDS_BY_USER
};

fs.writeFileSync(DATA_FILE, JSON.stringify(nextDb, null, 2), 'utf8');
console.log(
  JSON.stringify({
    ok: true,
    users: nextDb.users.length,
    listings: nextDb.listings.length,
    orders: nextDb.orders.length,
    favoritesThpt: FAVORITE_IDS_BY_USER['u-demo-thpt'].length,
    favoritesUni: FAVORITE_IDS_BY_USER['u-demo-uni'].length,
    favoritesGuest: FAVORITE_IDS_BY_USER.guest.length
  })
);
