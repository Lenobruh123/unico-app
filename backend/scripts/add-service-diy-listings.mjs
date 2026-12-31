import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '..', 'unico-data.json');
const TURBO_FILE = path.resolve(__dirname, '..', 'unico-local-turbo.json');

const NEW_ITEMS = [
  // ==================== 12 DỊCH VỤ HSSV (service) ====================
  {
    id: 'prod-646',
    title: 'Dựng video CapCut / Premiere Pro cho bài thuyết trình, vlog CLB & sự kiện trường',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 110000,
    oldPrice: 180000,
    sellerId: 'u-sv-fpt',
    location: 'Online / Giao file Google Drive chất lượng Full HD',
    condition: 'Trả bản nháp trong 24 giờ',
    featured: true,
    sold: 21,
    image: '/products/prod-62-fix-2.webp',
    images: ['/products/prod-62-fix-2.webp', '/products/prod-40.jpg'],
    description: 'Nhận cắt ghép, thêm phụ đề động, hiệu ứng chuyển cảnh mượt và căn chỉnh nhạc nền bản quyền cho video dự thi khởi nghiệp, recap sự kiện CLB hoặc bài tập nhóm truyền thông.',
    details: {
      turnaround: '24 - 36 giờ tùy độ dài video (1-5 phút)',
      revisions: 'Hỗ trợ chỉnh sửa 3 lần miễn phí',
      deliveryFormat: 'File MP4 Full HD 1080p/60fps qua Google Drive'
    },
    createdAt: '2026-12-20T09:10:00.000Z'
  },
  {
    id: 'prod-647',
    title: 'Code web landing page React / HTML-CSS cho đồ án môn học & dự án khởi nghiệp HSSV',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 260000,
    oldPrice: 420000,
    sellerId: 'u-sv-ptit',
    location: 'Cổng PTIT Hà Đông / Online GitHub + Google Meet',
    condition: 'Bàn giao source sạch + hướng dẫn chạy',
    featured: true,
    sold: 15,
    image: '/products/prod-26.jpg',
    images: ['/products/prod-26.jpg', '/products/prod-61-fix.webp'],
    description: 'Sinh viên năm 3 CNTT PTIT nhận dựng giao diện website responsive chuẩn Mobile/Desktop, hướng dẫn giải thích cấu trúc mã nguồn chi tiết để bạn tự tin bảo vệ trước hội đồng.',
    details: {
      turnaround: '2 - 4 ngày hoàn thiện kèm bản preview online',
      revisions: 'Hỗ trợ sửa bố cục & giải đáp code 2 buổi Meet',
      deliveryFormat: 'Repo GitHub + link deploy Vercel/GitHub Pages'
    },
    createdAt: '2026-12-20T10:15:00.000Z'
  },
  {
    id: 'prod-648',
    title: 'Gia sư Hóa Học & Sinh Học khối B00 ôn thi đại học kèm bài tập phân dạng',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 130000,
    oldPrice: 190000,
    sellerId: 'u-hs-ams',
    location: 'Thư viện trường / Google Meet có bảng vẽ',
    condition: 'Học 90 phút/buổi · Có tài liệu tổng hợp',
    featured: false,
    sold: 13,
    image: '/products/prod-60-fix-2.webp',
    images: ['/products/prod-60-fix-2.webp', '/products/prod-67-fix.webp'],
    description: 'Nhận kèm 1-1 Hóa hữu cơ, vô cơ và Sinh học di truyền từ mất gốc đến vận dụng cao, tặng kèm file sơ đồ tư duy phản ứng và bộ đề thi thử các trường chuyên.',
    details: {
      turnaround: '90 phút/buổi linh hoạt tối thứ 2 - Chủ nhật',
      revisions: 'Chữa bài tập về nhà qua hộp thư UniCo hàng ngày',
      deliveryFormat: 'Trực tiếp tại khu vực Cầu Giấy hoặc online'
    },
    createdAt: '2026-12-20T11:20:00.000Z'
  },
  {
    id: 'prod-649',
    title: 'Soạn thảo, căn chỉnh chuẩn mục lục tự động Word & biểu đồ báo cáo thực tập / NCKH',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 75000,
    oldPrice: 130000,
    sellerId: 'u-sv-neu',
    location: 'Cổng ĐH Kinh tế Quốc dân / Giao file online',
    condition: 'Chuẩn quy định Times New Roman 13-14pt',
    featured: true,
    sold: 34,
    image: '/products/prod-71-fix-2.webp',
    images: ['/products/prod-71-fix-2.webp', '/products/prod-62-fix-1.webp'],
    description: 'Nhận căn lề chuẩn báo cáo NCKH, khóa luận, hồ sơ SV_STARTUP: đánh số trang tự động, danh mục bảng biểu/hình ảnh, trích dẫn tài liệu tham khảo APA/IEEE không lỗi nhảy dòng.',
    details: {
      turnaround: '6 - 18 giờ tùy độ dài báo cáo',
      revisions: 'Chỉnh sửa miễn phí đến khi nộp in đóng quyển',
      deliveryFormat: 'File .DOCX + bản PDF sẵn sàng in ấn'
    },
    createdAt: '2026-12-20T13:05:00.000Z'
  },
  {
    id: 'prod-650',
    title: 'Thiết kế Poster, Standee, Bộ nhận diện sự kiện CLB & Ấn phẩm truyền thông Facebook',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 120000,
    oldPrice: 200000,
    sellerId: 'u-sv-ftu',
    location: 'Cổng Chùa Láng / Giao file online toàn quốc',
    condition: 'Bàn giao 2 phương án phối màu',
    featured: false,
    sold: 19,
    image: '/products/prod-62-fix-1.webp',
    images: ['/products/prod-62-fix-1.webp', '/products/prod-66-fix-2.webp'],
    description: 'Cựu trưởng ban Truyền thông CLB nhận thiết kế bộ ấn phẩm tuyển thành viên, giải bóng đá, workshop hoặc cuộc thi học thuật chuẩn kích thước in ấn và đăng Fanpage.',
    details: {
      turnaround: '24 giờ trả bản demo đầu tiên',
      revisions: 'Hỗ trợ chỉnh sửa chữ và bố cục 3 lần',
      deliveryFormat: 'PNG độ phân giải cao + file gốc Figma/Canva'
    },
    createdAt: '2026-12-20T14:15:00.000Z'
  },
  {
    id: 'prod-651',
    title: 'Chấm chữa IELTS Writing Task 1 & 2 chi tiết từng câu kèm nâng cấp từ vựng Band 7.5+',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 65000,
    oldPrice: 110000,
    sellerId: 'u-sv-hanu',
    location: 'Online qua Google Docs / Thư viện HANU',
    condition: 'Trả bài chấm kỹ trong 24 giờ',
    featured: true,
    sold: 28,
    image: '/products/prod-80.jpg',
    images: ['/products/prod-80.jpg', '/products/prod-71-fix-1.webp'],
    description: 'Nhận sửa lỗi ngữ pháp, mạch lập luận Coherence & Cohesion và viết lại các câu yếu theo văn phong học thuật chuẩn tiêu chí chấm thi IELTS (tặng kèm 1 bài mẫu tham khảo).',
    details: {
      turnaround: 'Trong vòng 24 giờ sau khi nhận bài viết',
      revisions: 'Giải đáp thắc mắc chi tiết trong comment Docs',
      deliveryFormat: 'File Google Docs nhận xét từng đoạn + điểm 4 tiêu chí'
    },
    createdAt: '2026-12-20T15:30:00.000Z'
  },
  {
    id: 'prod-652',
    title: 'Hỗ trợ phân tích dữ liệu SPSS / Excel & lập bảng khảo sát Google Forms cho bài NCKH',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 150000,
    oldPrice: 250000,
    sellerId: 'u-sv-neu',
    location: 'Khu vực Kinh tế Quốc dân / Online Meet',
    condition: 'Chạy mô hình + hướng dẫn đọc kết quả',
    featured: false,
    sold: 16,
    image: '/products/prod-51.jpg',
    images: ['/products/prod-51.jpg', '/products/prod-60-fix-1.webp'],
    description: 'Hướng dẫn làm sạch dữ liệu khảo sát, chạy Cronbach Alpha, EFA, hồi quy tuyến tính trên SPSS/Excel và giải thích ý nghĩa bảng số liệu để bạn tự viết phần nhận xét.',
    details: {
      turnaround: '24 - 48 giờ kèm buổi giải thích 30 phút',
      revisions: 'Hỗ trợ chạy lại nếu cần lọc thêm biến khảo sát',
      deliveryFormat: 'File dữ liệu .SAV/.XLSX + bảng tổng hợp Word'
    },
    createdAt: '2026-12-20T16:40:00.000Z'
  },
  {
    id: 'prod-653',
    title: 'Rà soát câu chữ, trích dẫn văn bản pháp lý & slide thuyết trình môn Pháp luật đại cương',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 85000,
    oldPrice: 140000,
    sellerId: 'u-sv-hlu',
    location: 'Cổng ĐH Luật Nguyễn Chí Thanh / Online',
    condition: 'Sinh viên năm 3 ĐH Luật Hà Nội',
    featured: false,
    sold: 12,
    image: '/products/prod-67-fix.webp',
    images: ['/products/prod-67-fix.webp', '/products/prod-71-fix-2.webp'],
    description: 'Hỗ trợ kiểm tra tính chính xác của điều khoản trích dẫn, cấu trúc tình huống thảo luận nhóm và thiết kế slide mạch lạc cho các môn Pháp luật đại cương, Luật Kinh tế.',
    details: {
      turnaround: '24 giờ trả bản góp ý chi tiết',
      revisions: 'Hỗ trợ đối chiếu lại 2 lần trước khi nộp',
      deliveryFormat: 'File Docs đánh dấu sửa đổi + tài liệu viện dẫn'
    },
    createdAt: '2026-12-20T17:20:00.000Z'
  },
  {
    id: 'prod-654',
    title: 'Vẽ bản vẽ kỹ thuật AutoCAD 2D & hướng dẫn đọc bản vẽ cơ khí, xây dựng cho sinh viên năm 1-2',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 140000,
    oldPrice: 220000,
    sellerId: 'u-sv-utc',
    location: 'Cổng ĐH Giao thông Vận tải / Online',
    condition: 'Chuẩn nét vẽ, layer & khung tên TCVN',
    featured: false,
    sold: 17,
    image: '/products/prod-61-fix.webp',
    images: ['/products/prod-61-fix.webp', '/products/prod-26.jpg'],
    description: 'Nhận hướng dẫn vẽ hình chiếu, mặt cắt, căn chỉnh tỉ lệ layout và xuất file PDF in A3/A4 đúng chuẩn layer TCVN cho đồ án Hình họa – Vẽ kỹ thuật.',
    details: {
      turnaround: '1 - 2 ngày tùy số lượng bản vẽ',
      revisions: 'Chỉnh sửa theo góp ý của giảng viên 2 lần',
      deliveryFormat: 'File .DWG chuẩn layer + PDF sẵn in ấn'
    },
    createdAt: '2026-12-21T08:15:00.000Z'
  },
  {
    id: 'prod-655',
    title: 'Hướng dẫn giải nhanh trắc nghiệm Casio fx-580VN X môn Toán 12 (1 kèm 1 hoặc nhóm nhỏ)',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 95000,
    oldPrice: 150000,
    sellerId: 'u-hs-cva',
    location: 'Cổng THPT Chu Văn An / Hồ Tây / Meet',
    condition: 'Kèm tài liệu 40 kỹ thuật bấm máy',
    featured: false,
    sold: 22,
    image: '/products/prod-72.jpg',
    images: ['/products/prod-72.jpg', '/products/prod-60-fix-1.webp'],
    description: 'Chia sẻ bí quyết dùng Casio fx-580VN X kiểm tra nhanh tích phân, số phức, khảo sát hàm số và phương trình mũ-logarit giúp tiết kiệm 15-20 phút trong phòng thi.',
    details: {
      turnaround: 'Buổi hướng dẫn 90 phút + file công thức PDF',
      revisions: 'Giải đáp các dạng bài lạ qua chat trong 7 ngày',
      deliveryFormat: 'Trực tiếp tại quán cà phê học bài hoặc online'
    },
    createdAt: '2026-12-21T09:30:00.000Z'
  },
  {
    id: 'prod-656',
    title: 'Chụp ảnh chân dung profile CV, ảnh thẻ học sinh & chỉnh da tự nhiên tại khu vực Sơn Tây',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 160000,
    oldPrice: 260000,
    sellerId: 'u-hs-st-1',
    location: 'THPT Sơn Tây / Thành cổ Sơn Tây',
    condition: 'Trả 25 ảnh retouch màu trong trẻo',
    featured: false,
    sold: 9,
    image: '/products/prod-66-fix-2.webp',
    images: ['/products/prod-66-fix-2.webp', '/products/prod-66-fix-1.webp'],
    description: 'Nhận chụp ảnh chân dung ngoại cảnh, ảnh áo dài, ảnh thẻ hồ sơ đại học bằng máy ảnh Sony kèm ống chân dung xóa phông. Không cần biết tạo dáng trước, hỗ trợ căn góc tự nhiên.',
    details: {
      turnaround: 'Trả ảnh gốc trong ngày, ảnh chỉnh màu sau 24h',
      revisions: 'Chỉnh lại ánh sáng/màu sắc 2 lần theo ý thích',
      deliveryFormat: 'Link Google Drive gốc + bản crop sẵn cho CV'
    },
    createdAt: '2026-12-21T10:45:00.000Z'
  },
  {
    id: 'prod-657',
    title: 'Sửa lỗi cài đặt môi trường lập trình Python / C++ / VS Code & kèm thuật toán cơ bản',
    category: 'Dịch vụ HSSV',
    type: 'service',
    price: 70000,
    oldPrice: 120000,
    sellerId: 'u-sv-qghn',
    location: 'Khu vực Xuân Thủy ĐHQG / UltraViewer / Meet',
    condition: 'Hỗ trợ nhanh trong 45 phút',
    featured: false,
    sold: 25,
    image: '/products/prod-40.jpg',
    images: ['/products/prod-40.jpg', '/products/prod-61-fix.webp'],
    description: 'Hỗ trợ học sinh lớp 10-12 và sinh viên năm nhất cài đặt compiler C++/Python/Java, gỡ lỗi thư viện, Git cơ bản và luyện tư duy giải bài tập nhập môn lập trình.',
    details: {
      turnaround: '45 - 60 phút xử lý dứt điểm lỗi môi trường',
      revisions: 'Hỗ trợ hỏi đáp thêm trong 7 ngày sau buổi học',
      deliveryFormat: 'Trực tiếp tại Xuân Thủy hoặc qua Google Meet'
    },
    createdAt: '2026-12-21T11:50:00.000Z'
  },

  // ==================== 12 GÓC DIY & HANDMADE (diy) ====================
  {
    id: 'prod-658',
    title: 'Bó hoa len tulip 5 bông pastel kèm đèn LED đom đóm gói giấy Hàn Quốc',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 165000,
    oldPrice: 240000,
    sellerId: 'u-hs-tt-2',
    location: 'Cổng THPT Tùng Thiện / Sơn Tây',
    condition: 'Đan tay mới 100% kèm túi kính',
    featured: true,
    sold: 26,
    image: '/products/prod-64-fix-2.webp',
    images: ['/products/prod-64-fix-2.webp', '/products/prod-64-fix-1.webp'],
    description: 'Bó 5 bông tulip móc thủ công từ len Milk Cotton mềm mịn tông hồng phấn – kem sữa, quấn sẵn dây đèn LED vàng ấm và tặng kèm thiệp viết lời chúc miễn phí.',
    details: {
      leadTime: '1 - 2 ngày hoàn thiện (có sẵn 2 bó giao ngay)',
      customizable: 'Chọn màu hoa (hồng, kem, tím lavender, xanh mint)',
      material: 'Len Milk Cotton 125g + giấy gói chống thấm + đèn LED'
    },
    stock: 8,
    createdAt: '2026-12-21T13:10:00.000Z'
  },
  {
    id: 'prod-659',
    title: 'Chậu hoa hướng dương len mini để bàn học giúp góc ôn thi thêm tươi sáng',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 89000,
    oldPrice: 135000,
    sellerId: 'u-hs-st-2',
    location: 'Cổng THPT Sơn Tây / Giao nội khu',
    condition: 'Làm thủ công tỉ mỉ từng cánh',
    featured: true,
    sold: 33,
    image: '/products/prod-64-fix-1.webp',
    images: ['/products/prod-64-fix-1.webp', '/products/prod-65-fix-2.webp'],
    description: 'Chậu hướng dương len cao 15cm đan chắc tay, đứng vững trên bàn học hoặc kệ sách KTX. Ý nghĩa luôn hướng về phía trước, rất hợp tặng bạn thi học sinh giỏi hoặc tốt nghiệp.',
    details: {
      leadTime: 'Có sẵn hàng · Đặt số lượng >5 mất 2 ngày',
      customizable: 'Tặng kèm tag gỗ nhỏ ghi tên hoặc lời chúc',
      material: 'Len cotton sợi mịn + chậu đan nặng đáy chống đổ'
    },
    stock: 10,
    createdAt: '2026-12-21T14:20:00.000Z'
  },
  {
    id: 'prod-660',
    title: 'Móc khóa len hình thỏ & vịt đội nón cử nhân móc tay treo balo đi học',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 49000,
    oldPrice: 80000,
    sellerId: 'u-hs-kl',
    location: 'Cổng THPT Kim Liên / Đống Đa',
    condition: 'Hàng handmade mới 100%',
    featured: false,
    sold: 38,
    image: '/products/prod-65-fix-2.webp',
    images: ['/products/prod-65-fix-2.webp', '/products/prod-65-fix-1.webp'],
    description: 'Thú len amigurumi cao 8cm nhồi bông gòn bi căng tròn, mắt chốt an toàn không bong tróc, gắn khoen càng cua inox sáng bóng treo cặp sách hoặc chìa khóa xe.',
    details: {
      leadTime: '1 ngày (nhận làm đồng phục móc khóa cho cả lớp)',
      customizable: 'Tùy chọn màu khăn choàng và chữ thêu trên mũ',
      material: 'Len cotton Hàn Quốc + bông bi đàn hồi + khoen inox'
    },
    stock: 14,
    createdAt: '2026-12-21T15:30:00.000Z'
  },
  {
    id: 'prod-661',
    title: 'Túi tote vải canvas vẽ tay họa tiết tối giản & nhận vẽ tên/logo CLB theo yêu cầu',
    category: 'Quà Handmade & DIY',
    type: 'diy',
    price: 95000,
    oldPrice: 155000,
    sellerId: 'u-hs-vd',
    location: 'Cổng THPT Việt Đức / Hoàn Kiếm',
    condition: 'Vẽ màu Acrylic chống lem nước',
    featured: true,
    sold: 19,
    image: '/products/prod-79.jpg',
    images: ['/products/prod-79.jpg', '/products/prod-64.jpg'],
    description: 'Túi canvas dày 34x38cm đựng vừa laptop 14 inch và sách giáo khoa, vẽ thủ công bằng màu acrylic chuyên dụng cho vải đã sấy cố định nên giặt nhẹ không phai.',
    details: {
      leadTime: '2 ngày vẽ & sấy khô màu hoàn thiện',
      customizable: 'Nhận vẽ nhân vật chibi, slogan hoặc logo lớp',
      material: 'Vải canvas mộc dày có khóa kéo + màu Acrylic vải'
    },
    stock: 7,
    createdAt: '2026-12-21T16:40:00.000Z'
  },
  {
    id: 'prod-662',
    title: 'Bộ Bookmark ép hoa khô & thư pháp động lực học tập (Set 5 chiếc bọc màng cứng)',
    category: 'Quà Handmade & DIY',
    type: 'diy',
    price: 39000,
    oldPrice: 65000,
    sellerId: 'u-hs-pdp',
    location: 'Cổng THPT Phan Đình Phùng / Ba Đình',
    condition: 'Thủ công mới 100% kèm tua rua',
    featured: false,
    sold: 46,
    image: '/products/prod-86.jpg',
    images: ['/products/prod-86.jpg', '/products/prod-80.jpg'],
    description: 'Set 5 kẹp sách handmade ép hoa thật khô tự nhiên kết hợp câu trích dẫn tiếng Anh/Việt viết tay calligraphy, ép plastic trong suốt chống nước và gắn dây tua rua pastel.',
    details: {
      leadTime: 'Có sẵn giao ngay tại cổng trường',
      customizable: 'Nhận viết tên riêng hoặc câu quote bạn yêu thích',
      material: 'Hoa khô tự nhiên + giấy mỹ thuật 300gsm + màng ép cứng'
    },
    stock: 20,
    createdAt: '2026-12-21T17:50:00.000Z'
  },
  {
    id: 'prod-663',
    title: 'Mô hình Gunpla SD / HG lắp sẵn kẻ line sắc nét trưng bày bàn học kèm đế đứng',
    category: 'Mô hình & DIY',
    type: 'diy',
    price: 220000,
    oldPrice: 340000,
    sellerId: 'u-hs-tt-3',
    location: 'Cổng THPT Tùng Thiện / Sơn Tây',
    condition: 'Đã hoàn thiện sạch nhựa thừa',
    featured: false,
    sold: 8,
    image: '/products/prod-11.jpg',
    images: ['/products/prod-11.jpg', '/products/prod-10.jpg'],
    description: 'Mô hình lắp ráp tỉ mỉ, đã xử lý sạch vết cắt, kẻ panel line nổi khối và dán đầy đủ decal kèm action base trong suốt giúp tạo dáng bay cực ngầu trên bàn học.',
    details: {
      leadTime: 'Có sẵn 2 mẫu hoặc nhận đặt lắp theo mã kit',
      customizable: 'Có thể chọn phủ mờ (matte) hoặc phủ bóng',
      material: 'Nhựa PS chính hãng + mực kẻ line Gundam Marker'
    },
    stock: 3,
    createdAt: '2026-12-22T08:15:00.000Z'
  },
  {
    id: 'prod-664',
    title: 'Kệ gỗ mini 2 tầng để bàn học + hộp đựng bút tự lắp ghép phong cách tối giản',
    category: 'Mô hình & DIY',
    type: 'diy',
    price: 105000,
    oldPrice: 175000,
    sellerId: 'u-sv-utc',
    location: 'Cổng ĐH Giao thông Vận tải / Cầu Giấy',
    condition: 'Cắt CNC khít chuẩn · Mới 100%',
    featured: false,
    sold: 15,
    image: '/products/prod-70-fix.webp',
    images: ['/products/prod-70-fix.webp', '/products/prod-67-fix.webp'],
    description: 'Kệ gỗ nhỏ gọn giúp sắp xếp máy tính Casio, bút highlight, sổ tay và giá đỡ điện thoại ngay ngắn trên bàn KTX. Lắp ghép bằng ngàm gỗ chắc chắn trong 5 phút.',
    details: {
      leadTime: 'Có sẵn hàng giao trong ngày',
      customizable: 'Tặng kèm bộ sticker trang trí góc học tập',
      material: 'Gỗ MDF phủ melamine chống xước dày 9mm'
    },
    stock: 6,
    createdAt: '2026-12-22T09:20:00.000Z'
  },
  {
    id: 'prod-665',
    title: 'Vòng tay hạt cườm & charm cỏ 4 lá handmade phối màu pastel (Set đôi cho bạn thân)',
    category: 'Quà Handmade & DIY',
    type: 'diy',
    price: 55000,
    oldPrice: 90000,
    sellerId: 'u-hs-yh',
    location: 'Cổng THPT Yên Hòa / Cầu Giấy',
    condition: 'Xâu tay mới 100% kèm hộp nhỏ',
    featured: false,
    sold: 37,
    image: '/products/prod-65-fix-1.webp',
    images: ['/products/prod-65-fix-1.webp', '/products/prod-64-fix-2.webp'],
    description: 'Set 2 vòng tay hạt cườm thủy tinh phối charm cỏ 4 lá may mắn và dây rút điều chỉnh vừa mọi cổ tay. Có túi zip giấy kraft nhỏ xinh làm quà tặng bạn cùng bàn.',
    details: {
      leadTime: '1 ngày hoàn thiện theo kích thước cổ tay',
      customizable: 'Tùy chọn chữ cái tên viết tắt (tối đa 5 ký tự)',
      material: 'Hạt cườm thủy tinh Nhật + dây dù sáp không xù'
    },
    stock: 12,
    createdAt: '2026-12-22T10:30:00.000Z'
  },
  {
    id: 'prod-666',
    title: 'Sổ Planner học tập tự đóng gáy lò xo (120 trang giấy kem 100gsm chống lem mực)',
    category: 'Quà Handmade & DIY',
    type: 'diy',
    price: 68000,
    oldPrice: 115000,
    sellerId: 'u-sv-ftu',
    location: 'Cổng ĐH Ngoại thương / Chùa Láng',
    condition: 'In & đóng gáy thủ công mới 100%',
    featured: true,
    sold: 29,
    image: '/products/prod-67-fix.webp',
    images: ['/products/prod-67-fix.webp', '/products/prod-86.jpg'],
    description: 'Sổ kế hoạch học kỳ tự thiết kế gồm trang mục tiêu GPA, thời khóa biểu, habit tracker và lưới dot-grid 5mm viết bút gel/highlight không thấm sang mặt sau.',
    details: {
      leadTime: 'Có sẵn 3 mẫu bìa tối giản · In tên riêng 1 ngày',
      customizable: 'Nhận in tên chủ sở hữu lên bìa miễn phí',
      material: 'Giấy kem chống lóa 100gsm + bìa cứng cán mờ'
    },
    stock: 11,
    createdAt: '2026-12-22T11:45:00.000Z'
  },
  {
    id: 'prod-667',
    title: 'Nến thơm sáp đậu nành handmade hương trà trắng & gỗ tuyết tùng thư giãn khi ôn bài',
    category: 'Quà Handmade & DIY',
    type: 'diy',
    price: 85000,
    oldPrice: 140000,
    sellerId: 'u-hs-ams',
    location: 'Cổng THPT Chuyên Amsterdam / Hoàng Minh Giám',
    condition: 'Đổ tay sáp thực vật 100% · Hũ 120g',
    featured: false,
    sold: 24,
    image: '/products/prod-67.jpg',
    images: ['/products/prod-67.jpg', '/products/prod-64-fix-2.webp'],
    description: 'Nến thơm làm từ sáp đậu nành tự nhiên ít khói, bấc cotton không chì, mùi trà trắng thanh mát giúp giảm căng thẳng mùa thi. Đốt liên tục được khoảng 25 giờ.',
    details: {
      leadTime: 'Có sẵn 3 mùi (Trà trắng, Oải hương, Cam quế)',
      customizable: 'Tặng kèm hộp quà ruy băng + diêm dài',
      material: '100% sáp đậu nành + tinh dầu thiên nhiên + hũ thủy tinh'
    },
    stock: 9,
    createdAt: '2026-12-22T13:00:00.000Z'
  },
  {
    id: 'prod-668',
    title: 'Túi đựng bình nước đan len móc tay họa tiết caro có dây đeo chéo tiện mang đi học',
    category: 'Hoa Len & DIY',
    type: 'diy',
    price: 72000,
    oldPrice: 120000,
    sellerId: 'u-hs-cva',
    location: 'Cổng THPT Chu Văn An / Thụy Khuê',
    condition: 'Đan tay dày dặn mới 100%',
    featured: false,
    sold: 18,
    image: '/products/prod-64.jpg',
    images: ['/products/prod-64.jpg', '/products/prod-67.jpg'],
    description: 'Túi đan len co giãn vừa bình giữ nhiệt 500ml – 750ml, bảo vệ bình không trầy xước khi treo xe đạp/xe máy, kèm dây đeo chéo dài êm vai.',
    details: {
      leadTime: '1 - 2 ngày đan theo màu chọn',
      customizable: 'Phối 2 màu tự chọn (kem-nâu, xanh-trắng, đen-xám)',
      material: 'Sợi cotton dệt 2mm bền chắc không bai dão'
    },
    stock: 8,
    createdAt: '2026-12-22T14:15:00.000Z'
  },
  {
    id: 'prod-669',
    title: 'Bộ Sticker học đường & nhãn vở minh họa chibi tự vẽ (Set 30 hình cắt sẵn chống nước)',
    category: 'Quà Handmade & DIY',
    type: 'diy',
    price: 35000,
    oldPrice: 55000,
    sellerId: 'u-sv-fpt',
    location: 'Khu CNC Hòa Lạc / Giao nội thành Hà Nội',
    condition: 'Decal PVC cán mờ chống nước',
    featured: false,
    sold: 52,
    image: '/products/prod-63-fix-2.webp',
    images: ['/products/prod-63-fix-2.webp', '/products/prod-65-fix-2.webp'],
    description: 'Bộ 30 sticker chủ đề sinh viên (deadline, cà phê sữa đá, mèo học bài, máy tính Casio) do chính sinh viên Thiết kế Đồ họa tự vẽ và cắt bế sẵn, dán laptop, bình nước cực bền màu.',
    details: {
      leadTime: 'Có sẵn hàng giao ngay trong ngày',
      customizable: 'Giảm 15% khi đặt combo 3 set cho nhóm bạn',
      material: 'Decal nhựa PVC chống nước, bóc không để lại keo'
    },
    stock: 25,
    createdAt: '2026-12-22T15:30:00.000Z'
  }
];

function applyToFile(filePath) {
  if (!fs.existsSync(filePath)) return { skipped: true };
  const db = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const userMap = new Map((db.users || []).map((u) => [u.id, u]));
  const existingIds = new Set((db.listings || []).map((l) => l.id));

  let added = 0;
  for (const item of NEW_ITEMS) {
    if (existingIds.has(item.id)) continue;
    const seller = userMap.get(item.sellerId);
    if (!seller) {
      throw new Error(`Không tìm thấy sellerId ${item.sellerId} trong ${path.basename(filePath)}`);
    }
    const fullItem = {
      id: item.id,
      title: item.title,
      category: item.category,
      type: item.type,
      price: item.price,
      oldPrice: item.oldPrice,
      school: seller.school,
      location: item.location,
      condition: item.condition,
      sellerName: seller.name,
      sellerId: seller.id,
      verifiedSeller: true,
      featured: Boolean(item.featured),
      sold: item.sold,
      stock: item.type === 'diy' ? (item.stock ?? 5) : null,
      image: item.image,
      images: item.images,
      description: item.description,
      details: item.details,
      createdAt: item.createdAt
    };
    db.listings.push(fullItem);
    added += 1;
  }

  fs.writeFileSync(filePath, JSON.stringify(db, null, 2), 'utf8');
  const counts = db.listings.reduce((acc, x) => {
    acc[x.type] = (acc[x.type] || 0) + 1;
    return acc;
  }, {});
  return { added, total: db.listings.length, counts };
}

const mainRes = applyToFile(DATA_FILE);
console.log('unico-data.json:', mainRes);
