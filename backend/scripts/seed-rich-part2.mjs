import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.resolve(__dirname, '..', 'unico-data.json');

const db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const listingById = new Map((db.listings || []).map((l) => [l.id, l]));

let msgSeq = 1;
const MESSAGES = [];

function addThread(listingId, turns) {
  const lst = listingById.get(listingId);
  if (!lst) return;
  for (const turn of turns) {
    let text = turn.text;
    if (turn.offer) {
      text = `__UNICO_OFFER__|${JSON.stringify({
        price: turn.offer.price,
        originalPrice: lst.price,
        note: turn.offer.note || 'Đề xuất giao dịch nhanh qua KnosPay / tại trường'
      })}`;
    } else if (turn.meetup) {
      text = `__UNICO_MEETUP__|${JSON.stringify({
        spot: turn.meetup.spot,
        time: turn.meetup.time,
        school: turn.meetup.school || lst.school,
        note: turn.meetup.note || ''
      })}`;
    }
    MESSAGES.push({
      id: `msg-${String(msgSeq++).padStart(3, '0')}`,
      listingId: lst.id,
      listingTitle: lst.title,
      senderRole: turn.role,
      senderName: turn.senderName,
      text,
      createdAt: turn.at
    });
  }
}

addThread('prod-4', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Chào anh Khoa, bộ combo 2 tai IEM kèm DAC NiceHCK còn đủ hộp EVA và tip thay thế không ạ?',
    at: '2026-12-08T08:45:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Còn đủ 2 hộp cứng chống sốc và gói hút ẩm nhé Quân, anh giữ kỹ nên mặt faceplate còn bóng loáng.',
    at: '2026-12-08T08:49:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    offer: {
      price: 720000,
      note: 'Em qua tận cổng Parabol lấy trực tiếp và thanh toán qua KnosPay ạ'
    },
    at: '2026-12-08T08:53:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Ok fix cho học sinh cấp 3 ham nghe nhạc nhé! Em đặt qua KnosPay rồi chiều qua test DAC thoải mái.',
    at: '2026-12-08T08:58:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    meetup: {
      spot: 'Cổng Parabol ĐH Bách Khoa',
      time: '17:15 chiều nay',
      school: 'ĐH Bách Khoa Hà Nội',
      note: 'Em mặc áo khoác đồng phục Tùng Thiện, mang sẵn điện thoại test cổng Type-C'
    },
    at: '2026-12-08T09:05:00.000Z'
  }
]);

addThread('prod-60', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Anh ơi tuần này em muốn đăng ký 2 buổi ôn chuyên đề Mũ - Logarit với Dao động điều hòa để thi cuối kỳ ạ.',
    at: '2026-12-09T13:30:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Được em nhé, anh gửi trước file 40 câu trắc nghiệm phân loại kèm mẹo bấm máy Casio fx-580VN X cho em làm thử trước buổi học.',
    at: '2026-12-09T13:36:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    meetup: {
      spot: 'Google Meet + Bảng vẽ online',
      time: '20:00 tối thứ 4 & thứ 6',
      school: 'Online / Thư viện Tạ Quang Bửu',
      note: 'Em vừa nạp tiền giữ chỗ 2 buổi qua KnosPay rồi ạ'
    },
    at: '2026-12-09T14:04:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Anh nhận được thông báo KnosPay giữ phí rồi nhé. Tối thứ 4 đúng 8h anh gửi link Meet cho Quân.',
    at: '2026-12-09T14:08:00.000Z'
  }
]);

addThread('prod-24', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Phím cơ TKL này dùng switch gì vậy anh, gõ ban đêm có ồn lắm không ạ?',
    at: '2026-12-13T14:55:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Red switch linear gõ êm ru em ơi, anh có lót sẵn foam tiêu âm đáy case rồi nên ngồi học khuya không sợ làm phiền đâu.',
    at: '2026-12-13T15:02:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Quá hợp lý luôn ạ, em vừa thanh toán KnosPay đơn #UC603812 rồi, anh bàn giao giúp em nhé!',
    at: '2026-12-13T15:25:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Anh đã đóng gói kèm keycap puller và dây cáp dù rồi, nhận hàng xong em test kỹ rồi bấm xác nhận trên UniCo nhé.',
    at: '2026-12-14T16:42:00.000Z'
  }
]);

addThread('prod-64', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Chị Linh ơi shop mình có nhận phối bó 3 bông hướng dương + 2 tulip hồng gói giấy kraft nâu không ạ?',
    at: '2026-12-14T07:55:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Phạm Khánh Linh (ĐH Ngoại thương (FTU))',
    text: 'Có nha Quân ơi, chị có sẵn hoa len móc tay rồi, phối thêm lá bạch đàn giả và tặng kèm thiệp viết tay miễn phí luôn.',
    at: '2026-12-14T08:04:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    meetup: {
      spot: 'Cổng chính ĐH Ngoại thương (Chùa Láng)',
      time: '16:30 chiều 15/12',
      school: 'ĐH Ngoại thương (FTU)',
      note: 'Em đã đặt qua KnosPay đơn #UC714209, chị ghi giúp em thiệp "Chúc mừng tốt nghiệp 12A1" nhé'
    },
    at: '2026-12-14T08:20:00.000Z'
  }
]);

addThread('prod-7', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Chào anh Huy, tai COZOY bản này còn đủ bộ eartip silicone trắng size S/M/L không ạ?',
    at: '2026-12-14T19:45:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Đỗ Quang Huy (PTIT)',
    text: 'Còn nguyên vỉ tip trắng chưa dùng tới luôn bạn ơi, mình chỉ dùng cặp tip foam riêng của mình thôi.',
    at: '2026-12-14T19:52:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    offer: {
      price: 420000,
      note: 'Chiều mai mình qua Thư viện ĐHQG lấy trực tiếp nhé'
    },
    at: '2026-12-14T20:05:00.000Z'
  }
]);

addThread('prod-1', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Máy sấy này có chế độ sấy mát không anh, công suất khoảng bao nhiêu W ạ?',
    at: '2026-12-14T10:12:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Có 2 nấc nhiệt ấm/nóng và nút gió mát riêng luôn em, công suất 1600W sấy khô nhanh mà không bị khét tóc.',
    at: '2026-12-14T10:20:00.000Z'
  }
]);

addThread('prod-51', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Anh Bảo ơi máy ASUS này RAM 8GB hay 16GB ạ, pin chạy liên tục được khoảng mấy tiếng?',
    at: '2026-12-14T12:15:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Hoàng Gia Bảo (ĐH Giao thông Vận tải (UTC))',
    text: 'Bản RAM 8GB SSD 512GB NVMe em nhé, còn trống 1 khe nâng cấp RAM. Pin lướt web làm Word được tầm 4 tiếng hơn.',
    at: '2026-12-14T12:24:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    offer: {
      price: 4950000,
      note: 'Cuối tuần em cùng anh trai qua Cầu Giấy test máy và thanh toán qua KnosPay 7 ngày ạ'
    },
    at: '2026-12-14T12:32:00.000Z'
  }
]);

addThread('prod-36', [
  {
    role: 'buyer',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Anh Mạnh ơi em nhận máy rồi nhưng kiểm tra tình trạng pin thấy báo bảo trì còn 71%, tụt hơi nhanh ạ.',
    at: '2026-12-13T19:15:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Vũ Đức Mạnh (ĐH FPT Hà Nội)',
    text: 'Ôi xin lỗi Quân nhé, anh dùng làm máy phát Wi-Fi cắm sạc suốt nên không để ý phần trăm pin. Em cứ mở đối chiếu KnosPay, anh hỗ trợ giảm 120k tiền thay pin mới hoặc hoàn tiền 100% cũng được.',
    at: '2026-12-13T19:24:00.000Z'
  }
]);

addThread('prod-10', [
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Chào Quân, mẫu HG Build Strike này khớp vai và cánh Build Booster còn chắc không em, có bị lỏng pose không?',
    at: '2026-12-08T12:50:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Dạ khớp cực chắc anh ơi, em bấm bằng kìm 2 lưỡi và xử lý ghẻ nhựa kỹ nên không sẹo nhựa, đứng tạo dáng cầm súng khiên thoải mái ạ.',
    at: '2026-12-08T12:56:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Tuyệt quá, anh vừa đặt qua KnosPay đơn #UC550192 rồi. Em bọc xốp chống sốc kỹ giúp anh nhé!',
    at: '2026-12-08T13:23:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Dạ em đã tháo rời cánh và vũ khí bọc từng lớp xốp nổ riêng vào hộp cứng rồi ạ, chiều mai em giao cho anh nhé.',
    at: '2026-12-08T13:30:00.000Z'
  }
]);

addThread('prod-62', [
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Quân ơi nhóm anh cần làm 18 slide bảo vệ đồ án Hệ thống nhúng, có sơ đồ khối và bảng thông số cảm biến thì làm kịp tối mai không em?',
    at: '2026-12-10T09:50:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Dạ kịp thoải mái anh ơi! Anh gửi em dàn ý nội dung + ảnh mạch thực tế qua Drive, chiều mai em gửi bản nháp cho nhóm duyệt trước ạ.',
    at: '2026-12-10T09:58:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Ok anh đã thanh toán KnosPay đơn #UC661204 và gửi link thư mục tài liệu rồi nhé.',
    at: '2026-12-10T10:19:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Em đã hoàn thiện đủ 18 slide kèm hiệu ứng chuyển cảnh mượt và gửi file .PPTX + link Canva cho anh rồi ạ!',
    at: '2026-12-11T17:52:00.000Z'
  }
]);

addThread('prod-35', [
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Gimbal Hohem G7 Pro này kẹp được iPhone 15 Pro Max không em, pin quay liên tục được lâu không?',
    at: '2026-12-13T09:30:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Kẹp tốt anh ơi, tải trọng tối đa 280g nên gắn 15 Pro Max cân bằng mượt không rung motor. Pin đầy quay sự kiện cả buổi 5-6 tiếng vô tư ạ.',
    at: '2026-12-13T09:38:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    meetup: {
      spot: 'Cổng trường THPT Kim Liên / Đặng Văn Ngữ',
      time: '14:00 chiều 14/12',
      school: 'THPT Kim Liên',
      note: 'Anh đặt KnosPay đơn #UC774821 để lấy quay video CLB Robocon'
    },
    at: '2026-12-13T10:05:00.000Z'
  }
]);

addThread('prod-17', [
  {
    role: 'buyer',
    senderName: 'Trịnh Hải Đăng (THPT Chu Văn An)',
    text: 'Chào Quân, xe Detech 50cc này đăng ký năm nào vậy bạn, giấy tờ đăng ký xe đầy đủ chứ?',
    at: '2026-12-14T15:10:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Xe đăng ký chính chủ tên bố mình năm 2024, đủ cavet và 2 chìa khóa zin nhé Đăng. Mới thay dầu và nhông xích tháng trước nên đi êm lắm.',
    at: '2026-12-14T15:18:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Trịnh Hải Đăng (THPT Chu Văn An)',
    offer: {
      price: 7500000,
      note: 'Cuối tuần mình cùng bố qua cổng trường xem xe và chạy thử trực tiếp nhé'
    },
    at: '2026-12-14T15:25:00.000Z'
  }
]);

addThread('prod-27', [
  {
    role: 'buyer',
    senderName: 'Phạm Khánh Linh (ĐH Ngoại thương (FTU))',
    text: 'Quân ơi máy Casio fx-580VN X còn tem chống giả Bitex phía sau không em? Chị mua cho em trai lớp 11.',
    at: '2026-12-14T12:55:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Dạ còn nguyên tem phản quang Bitex và nắp trượt mới cứng chị ơi, màn hình sáng rõ không mờ số nào ạ.',
    at: '2026-12-14T13:02:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Phạm Khánh Linh (ĐH Ngoại thương (FTU))',
    meetup: {
      spot: 'Cổng Hoàng Minh Giám / Cầu Giấy',
      time: '17:00 chiều mai',
      school: 'THPT Chuyên Hà Nội - Amsterdam',
      note: 'Chị đã thanh toán giữ tiền qua KnosPay đơn #UC367441 rồi nhé'
    },
    at: '2026-12-14T13:14:00.000Z'
  }
]);

addThread('prod-55', [
  {
    role: 'buyer',
    senderName: 'Đặng Thu Hà (ĐH Luật Hà Nội)',
    text: 'Em ơi đàn Casio Celviano này có tháo rời chân tủ để chở bằng xe bán tải được không em?',
    at: '2026-12-14T18:10:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Dạ tháo rời phần thân phím khỏi chân gỗ và thanh pedal rất dễ bằng 4 ốc vít dưới gầm chị ạ, em hỗ trợ tháo và bọc xốp cẩn thận luôn.',
    at: '2026-12-14T18:22:00.000Z'
  }
]);

addThread('prod-2', [
  {
    role: 'buyer',
    senderName: 'Hoàng Gia Bảo (ĐH Giao thông Vận tải (UTC))',
    text: 'Bao vợt Li-Ning này đựng vừa 2 cây vợt kèm 1 ống cầu không bạn ơi?',
    at: '2026-12-14T16:05:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Đựng vừa 2 cây vợt thoải mái bạn nhé, còn ống cầu thì bỏ thêm 1 hộp cầu 6 quả ở ngăn phụ bên hông là vừa khít.',
    at: '2026-12-14T16:12:00.000Z'
  }
]);

addThread('prod-63', [
  {
    role: 'buyer',
    senderName: 'Vũ Đức Mạnh (ĐH FPT Hà Nội)',
    text: 'Quân ơi anh có hộp kit RG Wing Zero EW mới nguyên runner, nhờ em ráp hoàn chỉnh, kẻ line xám + đen và phủ topcoat mờ hết bao lâu?',
    at: '2026-12-12T17:40:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Nguyễn Minh Quân (THPT Tùng Thiện)',
    text: 'Dạ bản RG nhiều chi tiết nhỏ nên em làm trong 2 ngày là xong đẹp ạ, em sẽ chụp ảnh từng phần thân, cánh và vũ khí gửi anh nghiệm thu trước khi giao.',
    at: '2026-12-12T17:50:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Vũ Đức Mạnh (ĐH FPT Hà Nội)',
    text: 'Ok em, anh đã đặt KnosPay đơn #UC378902 rồi nhé!',
    at: '2026-12-12T18:05:00.000Z'
  }
]);

addThread('prod-61', [
  {
    role: 'buyer',
    senderName: 'Phạm Khánh Linh (ĐH Ngoại thương (FTU))',
    text: 'Khoa ơi máy Dell XPS của mình dạo này quạt kêu to với nóng nhanh, chiều nay qua cổng Trần Đại Nghĩa vệ sinh + cài lại Win 11 được không?',
    at: '2026-12-11T12:40:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Được nhé Linh ơi, mình mang sẵn bộ tua-vít chuyên dụng, chổi chống tĩnh điện và keo tản nhiệt MX-4. Ngồi quán cà phê đối diện cổng trường 45 phút là xong.',
    at: '2026-12-11T12:48:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Phạm Khánh Linh (ĐH Ngoại thương (FTU))',
    text: 'Mình đặt qua KnosPay đơn #UC438710 rồi nhé, cảm ơn Khoa nhiều!',
    at: '2026-12-11T13:04:00.000Z'
  }
]);

addThread('prod-56', [
  {
    role: 'buyer',
    senderName: 'Bùi Minh Anh (ĐH Kinh tế Quốc dân (NEU))',
    text: 'Chào anh Khoa, iPad này bản dung lượng bao nhiêu GB ạ, có hỗ trợ Apple Pencil thế hệ 1 để ghi chú PDF không?',
    at: '2026-12-08T09:30:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Bản 64GB Wi-Fi chính hãng VN/A nhé Minh Anh, hỗ trợ Apple Pencil 1 mượt mà, anh tặng kèm luôn chuột Bluetooth không dây trong ảnh.',
    at: '2026-12-08T09:42:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Bùi Minh Anh (ĐH Kinh tế Quốc dân (NEU))',
    meetup: {
      spot: 'Cổng Trần Đại Nghĩa (giữa NEU & HUST)',
      time: '16:00 chiều nay',
      school: 'ĐH Bách Khoa Hà Nội',
      note: 'Em vừa thanh toán KnosPay đơn #UC410922 rồi ạ'
    },
    at: '2026-12-08T10:06:00.000Z'
  }
]);

addThread('prod-15', [
  {
    role: 'buyer',
    senderName: 'Lê Hoàng Nam (ĐHQG Hà Nội)',
    text: 'Chào Khoa, máy nén khí này bình dung tích bao nhiêu lít và nạp đầy bình mất khoảng mấy phút vậy bạn?',
    at: '2026-12-14T16:20:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Bình 12 lít chạy 2 đầu nén không dầu nên nạp đầy 8 bar chỉ mất khoảng 1 phút 15 giây thôi Nam ơi, tiếng êm hơn dòng có dầu nhiều.',
    at: '2026-12-14T16:30:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Lê Hoàng Nam (ĐHQG Hà Nội)',
    offer: {
      price: 1150000,
      note: 'Nhóm mình mua dùng chung cho xưởng mô hình kiến trúc, giao qua KnosPay nhé'
    },
    at: '2026-12-14T16:40:00.000Z'
  }
]);

addThread('prod-70', [
  {
    role: 'buyer',
    senderName: 'Lê Hoàng Nam (ĐHQG Hà Nội)',
    text: 'Khoa ơi kệ gỗ 4 tầng này kích thước chiều ngang bao nhiêu cm, để vừa bàn học KTX tiêu chuẩn không bạn?',
    at: '2026-12-14T18:05:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Ngang 50cm x cao 45cm x sâu 20cm bạn nhé, đặt gọn một góc bàn KTX vẫn dư chỗ mở laptop 15.6 inch thoải mái.',
    at: '2026-12-14T18:12:00.000Z'
  },
  {
    role: 'buyer',
    senderName: 'Lê Hoàng Nam (ĐHQG Hà Nội)',
    meetup: {
      spot: 'Sảnh KTX B9 ĐH Bách Khoa',
      time: '20:30 tối nay',
      school: 'ĐH Bách Khoa Hà Nội',
      note: 'Mình đặt 2 bộ màu trắng kem đơn #UC468109 qua lấy trực tiếp nhé'
    },
    at: '2026-12-14T18:22:00.000Z'
  }
]);

addThread('prod-5', [
  {
    role: 'buyer',
    senderName: 'Đỗ Quang Huy (PTIT)',
    text: 'Dây bện tím này chân 2-pin lồi hay phẳng vậy Khoa, cắm vừa Truthear Hexa với Moondrop Aria không?',
    at: '2026-12-14T13:55:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Chân 2-pin 0.78mm chuẩn phổ thông cắm vừa khít Aria, Hexa, Zero Red luôn nhé Huy ơi.',
    at: '2026-12-14T14:02:00.000Z'
  }
]);

addThread('prod-54', [
  {
    role: 'buyer',
    senderName: 'Đặng Thu Hà (ĐH Luật Hà Nội)',
    text: 'Lò vi sóng Sharp này còn đĩa thủy tinh xoay bên trong với vòng xoay đầy đủ không anh?',
    at: '2026-12-14T19:10:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Đủ nguyên đĩa thủy tinh zin và vòng con lăn nhé Hà ơi, quay nóng hộp cơm chỉ 1 phút rưỡi là nóng đều.',
    at: '2026-12-14T19:18:00.000Z'
  }
]);

addThread('prod-71', [
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Chào Kiệt, mình đang chuẩn bị nộp CV thực tập Embedded Firmware sang công ty Nhật, nhờ bạn review giúp phần mô tả đồ án và kỹ năng tiếng Anh nhé.',
    at: '2026-12-14T15:15:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Ngô Tuấn Kiệt (ĐH Hà Nội (HANU))',
    text: 'Ok Khoa ơi, bạn gửi bản CV Google Docs hiện tại và JD vị trí ứng tuyển qua nhé, mình sẽ tối ưu lại động từ hành động chuẩn ATS và comment chi tiết từng mục.',
    at: '2026-12-14T15:24:00.000Z'
  }
]);

addThread('prod-28', [
  {
    role: 'buyer',
    senderName: 'Trần Đăng Khoa (ĐH Bách Khoa Hà Nội)',
    text: 'Mạnh ơi Router ZTE Wi-Fi 6 này có chế độ Mesh hoặc làm Repeater kích sóng không dây được không?',
    at: '2026-12-14T16:55:00.000Z'
  },
  {
    role: 'seller',
    senderName: 'Vũ Đức Mạnh (ĐH FPT Hà Nội)',
    text: 'Có hỗ trợ EasyMesh và chế độ Repeater bắt Wi-Fi chính rồi phát lại băng tần 5GHz cực khỏe luôn Khoa ơi.',
    at: '2026-12-14T17:04:00.000Z'
  }
]);

const REVIEWS = [
  {
    id: 'rev-1',
    listingId: 'prod-4',
    orderId: 'ord-1001',
    reviewerName: 'Nguyễn Minh Quân',
    reviewerSchool: 'THPT Tùng Thiện',
    rating: 5,
    comment: 'Anh Khoa nhiệt tình, cho cắm DAC NiceHCK test thử trực tiếp tại cổng Parabol. Tai nghe giữ kỹ, âm chi tiết nghe nhạc Indie cực đã, thanh toán KnosPay rất yên tâm.',
    usedKnosPay: true,
    createdAt: '2026-12-09T10:05:00.000Z'
  },
  {
    id: 'rev-2',
    listingId: 'prod-60',
    orderId: 'ord-1002',
    reviewerName: 'Nguyễn Minh Quân',
    reviewerSchool: 'THPT Tùng Thiện',
    rating: 5,
    comment: 'Anh dạy dễ hiểu, chỉ nhiều mẹo bấm máy Casio fx-580VN X giải nhanh trắc nghiệm Mũ - Logarit giúp em tiết kiệm hẳn 15 phút làm đề.',
    usedKnosPay: true,
    createdAt: '2026-12-11T21:35:00.000Z'
  },
  {
    id: 'rev-3',
    listingId: 'prod-10',
    orderId: 'ord-2001',
    reviewerName: 'Trần Đăng Khoa',
    reviewerSchool: 'ĐH Bách Khoa Hà Nội',
    rating: 5,
    comment: 'Mô hình HG Build Strike ráp sạch ghẻ nhựa, khớp cứng cáp, Quân bọc xốp từng bộ phận nên mang về KTX không sứt mẻ chi tiết nào.',
    usedKnosPay: true,
    createdAt: '2026-12-09T18:15:00.000Z'
  },
  {
    id: 'rev-4',
    listingId: 'prod-62',
    orderId: 'ord-2002',
    reviewerName: 'Trần Đăng Khoa',
    reviewerSchool: 'ĐH Bách Khoa Hà Nội',
    rating: 5,
    comment: 'Slide thiết kế đúng chất tối giản kỹ thuật, biểu đồ và animation mượt, nhóm mình bảo vệ đồ án được thầy khen trình bày chuyên nghiệp.',
    usedKnosPay: true,
    createdAt: '2026-12-11T19:05:00.000Z'
  },
  {
    id: 'rev-5',
    listingId: 'prod-11',
    orderId: 'ord-3001',
    reviewerName: 'Trịnh Hải Đăng',
    reviewerSchool: 'THPT Chu Văn An',
    rating: 5,
    comment: 'Hộp MG Wing Gundam Zero Ver.Ka vuông vắn không móp góc, kiểm tra đủ từng bọc runner và decal nước. Giao dịch KnosPay nhanh gọn.',
    usedKnosPay: true,
    createdAt: '2026-12-07T18:10:00.000Z'
  },
  {
    id: 'rev-6',
    listingId: 'prod-43',
    orderId: 'ord-3002',
    reviewerName: 'Nguyễn Thảo Vy',
    reviewerSchool: 'THPT Yên Hòa',
    rating: 5,
    comment: 'Máy Xiaomi Redmi chụp ảnh 108MP rõ nét, pin trâu dùng cả ngày học thêm không hết. Bạn Quân tặng kèm cả ốp lưng và sạc nhanh.',
    usedKnosPay: true,
    createdAt: '2026-12-11T09:20:00.000Z'
  },
  {
    id: 'rev-7',
    listingId: 'prod-8',
    orderId: 'ord-3003',
    reviewerName: 'Lê Hoàng Nam',
    reviewerSchool: 'ĐHQG Hà Nội',
    rating: 5,
    comment: 'Củ tai nghe COZOY nằm nguyên trong khay mút không một vết xước, cắm vào dây bện tím nghe vocal rất ngọt.',
    usedKnosPay: true,
    createdAt: '2026-12-11T16:25:00.000Z'
  },
  {
    id: 'rev-8',
    listingId: 'prod-68',
    orderId: 'ord-3004',
    reviewerName: 'Trịnh Hải Đăng',
    reviewerSchool: 'THPT Chu Văn An',
    rating: 5,
    comment: 'Đèn bàn cảm ứng nhạy, 3 mức sáng dịu mắt ngồi học tối rất thích, nhận trực tiếp ở cổng trường không mất phí ship.',
    usedKnosPay: false,
    createdAt: '2026-12-11T16:10:00.000Z'
  },
  {
    id: 'rev-9',
    listingId: 'prod-69',
    orderId: 'ord-3004',
    reviewerName: 'Trịnh Hải Đăng',
    reviewerSchool: 'THPT Chu Văn An',
    rating: 5,
    comment: 'Balo dày dặn, ngăn chống sốc vừa khít laptop 15.6 inch, khóa kéo mượt.',
    usedKnosPay: false,
    createdAt: '2026-12-11T16:12:00.000Z'
  },
  {
    id: 'rev-10',
    listingId: 'prod-56',
    orderId: 'ord-4001',
    reviewerName: 'Bùi Minh Anh',
    reviewerSchool: 'ĐH Kinh tế Quốc dân (NEU)',
    rating: 5,
    comment: 'iPad vỏ nhôm đẹp như mới, check iCloud sạch sẽ tại chỗ, tặng kèm chuột Bluetooth dùng ghi chú bài giảng ở giảng đường cực tiện.',
    usedKnosPay: true,
    createdAt: '2026-12-09T12:05:00.000Z'
  },
  {
    id: 'rev-11',
    listingId: 'prod-38',
    orderId: 'ord-4002',
    reviewerName: 'Đặng Thu Hà',
    reviewerSchool: 'ĐH Luật Hà Nội',
    rating: 5,
    comment: 'Tủ lạnh Toshiba chạy êm ru, làm đá nhanh, anh Khoa còn nhiệt tình hỗ trợ khiêng tủ xuống tầng 1 lên xe giúp nhóm mình.',
    usedKnosPay: true,
    createdAt: '2026-12-10T10:25:00.000Z'
  },
  {
    id: 'rev-12',
    listingId: 'prod-61',
    orderId: 'ord-4003',
    reviewerName: 'Phạm Khánh Linh',
    reviewerSchool: 'ĐH Ngoại thương (FTU)',
    rating: 5,
    comment: 'Vệ sinh quạt và tra keo tản nhiệt xong máy Dell chạy mát hẳn, không còn hú quạt to như trước, cài Win + Office đầy đủ trong 45 phút.',
    usedKnosPay: true,
    createdAt: '2026-12-11T16:05:00.000Z'
  },
  {
    id: 'rev-13',
    listingId: 'prod-72',
    orderId: 'ord-4007',
    reviewerName: 'Nguyễn Thảo Vy',
    reviewerSchool: 'THPT Yên Hòa',
    rating: 5,
    comment: 'Bảng vẽ Wacom nhạy, đủ 3 ngòi dự phòng và hộp, mình dùng vẽ minh họa bài tập thiết kế rất mượt.',
    usedKnosPay: true,
    createdAt: '2026-12-11T20:05:00.000Z'
  },
  {
    id: 'rev-14',
    listingId: 'prod-67',
    orderId: 'ord-4008',
    reviewerName: 'Hoàng Gia Bảo',
    reviewerSchool: 'ĐH Giao thông Vận tải (UTC)',
    rating: 5,
    comment: 'Giáo trình Giải tích và Đại số sạch sẽ, có sẵn tập đề cương ôn thi cuối kỳ viết tay siêu có tâm.',
    usedKnosPay: false,
    createdAt: '2026-12-10T15:15:00.000Z'
  },
  {
    id: 'rev-15',
    listingId: 'prod-1',
    orderId: 'seed-ord-1',
    reviewerName: 'Vũ Đức Mạnh',
    reviewerSchool: 'ĐH FPT Hà Nội',
    rating: 5,
    comment: 'Máy sấy cầm đằm tay, gió mạnh mà gọn, nhận ngay ở KTX Bách Khoa không mất phí ship.',
    usedKnosPay: false,
    createdAt: '2026-12-12T15:00:00.000Z'
  },
  {
    id: 'rev-16',
    listingId: 'prod-64',
    orderId: 'seed-ord-4',
    reviewerName: 'Đặng Thu Hà',
    reviewerSchool: 'ĐH Luật Hà Nội',
    rating: 5,
    comment: 'Bó hoa len hướng dương đan đều mũi, phối giấy gói Hàn Quốc rất xinh, tặng bạn lễ tốt nghiệp ai cũng khen.',
    usedKnosPay: true,
    createdAt: '2026-12-12T17:30:00.000Z'
  },
  {
    id: 'rev-17',
    listingId: 'prod-65',
    orderId: 'seed-ord-5',
    reviewerName: 'Bùi Minh Anh',
    reviewerSchool: 'ĐH Kinh tế Quốc dân (NEU)',
    rating: 5,
    comment: 'Móc khóa gấu tốt nghiệp dễ thương xỉu, lớp mình đặt 15 cái làm quà kỷ yếu bạn Thảo Vy giao đúng hẹn.',
    usedKnosPay: true,
    createdAt: '2026-12-13T09:40:00.000Z'
  },
  {
    id: 'rev-18',
    listingId: 'prod-27',
    orderId: 'seed-ord-6',
    reviewerName: 'Trịnh Hải Đăng',
    reviewerSchool: 'THPT Chu Văn An',
    rating: 5,
    comment: 'Máy Casio fx-580VN X chuẩn chính hãng Bitex, phím bấm nảy, giá mềm hơn mua mới gần nửa.',
    usedKnosPay: true,
    createdAt: '2026-12-13T11:20:00.000Z'
  },
  {
    id: 'rev-19',
    listingId: 'prod-66',
    orderId: 'seed-ord-7',
    reviewerName: 'Phạm Khánh Linh',
    reviewerSchool: 'ĐH Ngoại thương (FTU)',
    rating: 5,
    comment: 'Anh Nam chụp có tâm, chỉnh màu Lightroom trong trẻo tự nhiên, trả đủ 50 ảnh nét căng sau đúng 1 ngày.',
    usedKnosPay: true,
    createdAt: '2026-12-13T16:45:00.000Z'
  },
  {
    id: 'rev-20',
    listingId: 'prod-71',
    orderId: 'seed-ord-8',
    reviewerName: 'Đỗ Quang Huy',
    reviewerSchool: 'PTIT',
    rating: 5,
    comment: 'Kiệt sửa CV tiếng Anh rất chi tiết, chỉnh lại cấu trúc chuẩn ATS giúp mình qua vòng lọc hồ sơ thực tập.',
    usedKnosPay: true,
    createdAt: '2026-12-13T18:10:00.000Z'
  }
];

db.messages = MESSAGES;
db.reviews = REVIEWS;

fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
console.log(
  JSON.stringify({
    ok: true,
    threads: new Set(MESSAGES.map((m) => m.listingId)).size,
    messages: MESSAGES.length,
    reviews: REVIEWS.length
  })
);
