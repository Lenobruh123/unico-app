import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Search,
  ShieldCheck,
  XCircle
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ALLOWED_ITEMS = [
  'Giáo trình đại học, sách ôn thi THPT, đề cương photo sạch đẹp, máy tính cầm tay.',
  'Đồ 2hand học sinh – sinh viên: laptop, bàn phím, đèn học, đồ dùng KTX, thời trang lịch sự.',
  'Dịch vụ kỹ năng HSSV: thiết kế slide thuyết trình, chụp ảnh kỷ yếu/ngoại khóa, gia sư môn học, sửa báo cáo/format Word.',
  'Sản phẩm thủ công & DIY: hoa len, móc khóa, thiệp handmade, vòng tay, đồ trang trí bàn học.'
];

const PROHIBITED_ITEMS = [
  'Tài liệu gian lận thi cử, thi hộ, làm hộ đồ án tốt nghiệp hoặc bài kiểm tra có tính điểm cấm.',
  'Hàng giả, hàng cấm, vũ khí, thuốc lá điện tử, chất kích thích và các vật phẩm vi phạm nội quy nhà trường.',
  'Tin đăng spam, giá ảo, dụ dỗ chuyển khoản cọc ngoài hệ thống không có bảo vệ KnosPay.',
  'Sử dụng thẻ học sinh/sinh viên giả mạo hoặc mượn danh tính người khác để vượt qua eKYC.'
];

const CHECKLISTS = [
  {
    title: 'Khi giao nhận đồ 2hand tại cổng trường / KTX',
    points: [
      'Ưu tiên hẹn giờ ra chơi hoặc tan học tại cổng chính, thư viện hoặc sảnh KTX đông người.',
      'Kiểm tra ngoại hình, số trang giáo trình hoặc test cổng kết nối/pin trước khi bấm xác nhận đã nhận hàng.',
      'Nếu mua đồ điện tử trên 200.000₫, luôn bật KnosPay Escrow để có thời gian test máy.'
    ]
  },
  {
    title: 'Khi đặt dịch vụ HSSV (Slide, Ảnh, Kèm học)',
    points: [
      'Chốt rõ yêu cầu, số lượng trang/ảnh, phong cách và hạn chót (deadline) ngay trong khung chat UniCo.',
      'Thống nhất số vòng chỉnh sửa miễn phí trước khi người bán bắt tay vào làm.',
      'Chỉ bấm xác nhận hoàn tất khi đã nhận đủ file đúng định dạng (.pptx, Google Drive, ảnh gốc).'
    ]
  },
  {
    title: 'Khi đặt quà tặng & sản phẩm DIY',
    points: [
      'Hỏi trước thời gian hoàn thiện (lead time) để kịp ngày tặng hoặc sự kiện lớp.',
      'Yêu cầu người bán gửi ảnh thành phẩm thực tế qua khung chat trước khi mang tới cổng trường.'
    ]
  }
];

export default function HelpPage() {
  const navigate = useNavigate();
  const { unverifiedOrderLimit, knosPayFeeRate } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [openIdx, setOpenIdx] = useState(0);

  const feePercent = Math.round((Number(knosPayFeeRate) || 0.05) * 100);

  const faqs = useMemo(
    () => [
      {
        cat: 'verify',
        q: 'Tại sao phải xác thực HSSV mới được đăng bán hoặc mua đơn giá trị cao?',
        a: `UniCo là chợ nội khu dành riêng cho học sinh THPT và sinh viên. Việc giới hạn tài khoản chưa xác thực ở mức tối đa ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫ và chỉ cho phép tài khoản đã xác thực đăng bán giúp chặn nick ảo và lừa đảo ngay từ đầu.`
      },
      {
        cat: 'verify',
        q: 'Học sinh THPT không có email .edu.vn thì xác thực bằng cách nào?',
        a: 'Bạn vào Hồ sơ cá nhân → mục Xác thực tài khoản HSSV, chọn phương thức "Thẻ HSSV + Đối chiếu khuôn mặt". Chỉ cần tải ảnh thẻ học sinh và bật camera (hoặc tải ảnh chân dung) để hệ thống đối chiếu trực tiếp trên trình duyệt và duyệt ngay lập tức.'
      },
      {
        cat: 'verify',
        q: 'Ảnh khuôn mặt chụp qua webcam có bị lưu trữ trên máy chủ không?',
        a: 'Không. Mô hình đối chiếu khuôn mặt chạy hoàn toàn cục bộ trên trình duyệt của bạn để tính điểm tương đồng. Chỉ ảnh thẻ HSSV (nếu bạn tải lên) mới được lưu trong kho lưu trữ bảo mật riêng tư.'
      },
      {
        cat: 'knospay',
        q: 'Phí KnosPay 5% do ai trả và khi nào người bán nhận được tiền?',
        a: `Phí bảo vệ ${feePercent}% được cộng vào phần thanh toán của người mua khi chọn chế độ KnosPay Escrow. Người bán nhận trọn 100% giá niêm yết ngay sau khi người mua xác nhận đã nhận đúng hàng/dịch vụ.`
      },
      {
        cat: 'knospay',
        q: 'Nếu người bán không giao đúng hẹn hoặc đồ bị lỗi thì sao?',
        a: 'Với đơn dùng KnosPay, bạn vào trang Đơn mua → mở chi tiết đơn hàng → bấm "Khiếu nại · đóng băng tiền" và nêu rõ lý do. Dòng tiền sẽ bị giữ lại để Trọng tài UniCo đối chiếu và hoàn tiền 100% nếu khiếu nại hợp lệ.'
      },
      {
        cat: 'trade',
        q: 'Tôi có thể vừa là Người mua vừa là Người bán trên cùng một tài khoản không?',
        a: 'Có. Sau khi xác thực HSSV thành công, bạn có thể chuyển qua lại bất kỳ lúc nào giữa trang Khám phá và Kênh người bán (/seller-center) để đăng bán đồ 2hand, dịch vụ hoặc đồ DIY.'
      },
      {
        cat: 'trade',
        q: 'Làm sao để giao dịch 0đ ship ngay tại trường của mình?',
        a: 'Bạn có thể dùng trang Khám phá theo Trường (/schools) hoặc bộ lọc Trường trên trang chủ để tìm các tin đăng cùng trường THPT / Đại học và hẹn gặp trực tiếp tại cổng trường hoặc KTX.'
      },
      {
        cat: 'service',
        q: 'Đăng bán dịch vụ HSSV và đồ DIY khác gì với đồ 2hand?',
        a: 'Đồ 2hand có quản lý số lượng tồn kho (hết hàng sẽ tự động ẩn nút đặt mua). Dịch vụ HSSV và đồ DIY cho phép nhận đơn liên tục kèm thông tin riêng như thời gian hoàn thiện, số lần chỉnh sửa và hình thức bàn giao.'
      }
    ],
    [unverifiedOrderLimit, feePercent]
  );

  const filteredFaqs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return faqs.filter((item) => {
      if (category !== 'all' && item.cat !== category) return false;
      if (!needle) return true;
      return item.q.toLowerCase().includes(needle) || item.a.toLowerCase().includes(needle);
    });
  }, [faqs, query, category]);

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-secondary hover:border-borderStrong hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>
        <div className="flex items-center gap-2">
          <Link
            to="/knospay"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 text-xs font-medium text-ink hover:border-borderStrong transition-colors"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-positive" strokeWidth={1.7} />
            <span>Trung tâm KnosPay</span>
          </Link>
          <Link
            to="/profile?section=verify"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
          >
            <span>Xác thực HSSV</span>
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-7 shadow-[var(--shadow-sm)] space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-borderSubtle bg-surfaceAlt px-3 py-1 text-[11px] font-medium text-secondary">
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span>Quy định cộng đồng &amp; Trung tâm trợ giúp UniCo</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-ink pt-1">
            Hướng dẫn giao dịch an toàn trong nội khu trường học
          </h1>
          <p className="text-xs sm:text-sm text-secondary max-w-2xl">
            Tổng hợp quy chuẩn hàng hóa được phép đăng bán, mẹo kiểm tra đồ khi gặp mặt tại cổng trường và giải đáp nhanh về eKYC HSSV &amp; KnosPay.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-xl border border-positive/30 bg-positiveSoft/40 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-positive">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              <span>Danh mục khuyến khích &amp; được phép</span>
            </div>
            <ul className="space-y-2 text-xs text-secondary leading-relaxed">
              {ALLOWED_ITEMS.map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-positive" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-danger/30 bg-dangerSoft/40 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-danger">
              <XCircle className="h-4 w-4" strokeWidth={1.75} />
              <span>Danh mục hạn chế &amp; nghiêm cấm</span>
            </div>
            <ul className="space-y-2 text-xs text-secondary leading-relaxed">
              {PROHIBITED_ITEMS.map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CHECKLISTS.map((box) => (
          <div
            key={box.title}
            className="rounded-2xl border border-borderSubtle bg-surface p-5 space-y-3 shadow-[var(--shadow-sm)]"
          >
            <h2 className="text-sm font-medium text-ink leading-snug">{box.title}</h2>
            <ul className="space-y-2 text-xs text-secondary leading-relaxed">
              {box.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-accent" strokeWidth={1.7} />
            <h2 className="text-base font-medium text-ink">Câu hỏi thường gặp (FAQ)</h2>
          </div>

          <div className="input-shell flex h-9 w-full sm:w-72 items-center gap-2 rounded-lg border border-borderSubtle bg-surfaceAlt px-3">
            <Search className="h-3.5 w-3.5 text-muted shrink-0" strokeWidth={1.6} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm câu hỏi về KnosPay, eKYC..."
              className="w-full bg-transparent text-xs text-ink placeholder:text-muted"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'verify', label: 'Xác thực HSSV' },
            { id: 'knospay', label: 'KnosPay & Tranh chấp' },
            { id: 'trade', label: 'Mua & Bán' },
            { id: 'service', label: 'Dịch vụ & DIY' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCategory(tab.id);
                setOpenIdx(0);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                category === tab.id
                  ? 'border-accent bg-accentSoft text-ink'
                  : 'border-borderSubtle bg-surfaceAlt/60 text-secondary hover:border-borderStrong'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filteredFaqs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-borderSubtle p-6 text-center text-xs text-muted">
              Không tìm thấy câu hỏi phù hợp với từ khóa của bạn.
            </div>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-borderSubtle bg-surfaceAlt/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="btn-multiline whitespace-normal flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-medium text-ink hover:bg-surfaceAlt/70 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.7}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-borderSubtle px-4 py-3 text-xs text-secondary leading-relaxed bg-surface/70">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
