import { useMemo, useState } from'react';
import { Link, useNavigate } from'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calculator,
  CheckCircle2,
  Lock,
  PackageCheck,
  QrCode,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wallet
} from'lucide-react';
import { useStore } from'../context/StoreContext';
import {
  BlurTextSwap,
  DissolveInput,
  NumberPopIn,
  SuccessCheck
} from'../components/MotionPrimitives';

const PRESET_AMOUNTS = [50000, 150000, 350000, 850000, 1500000];

const FLOW_STEPS = [
  {
    step: '01',
    title: 'Đặt đơn & chọn KnosPay Escrow',
    desc: 'Người mua chọn phương thức bảo vệ KnosPay khi thanh toán qua VietQR, MoMo hoặc ZaloPay.',
    icon: QrCode
  },
  {
    step: '02',
    title: 'KnosPay giữ tiền trung gian an toàn',
    desc: 'Khoản tiền được đóng băng ở trạng thái tạm giữ. Người bán thấy đơn đã được bảo chứng trước khi giao hàng hoặc làm dịch vụ.',
    icon: Lock
  },
  {
    step: '03',
    title: 'Giao tại cổng trường / Bàn giao file',
    desc: 'Hai bên gặp mặt tại cổng trường/KTX (0đ ship) hoặc bàn giao file online theo đúng hạn cam kết.',
    icon: PackageCheck
  },
  {
    step: '04',
    title: 'Xác nhận hài lòng & Giải ngân',
    desc: 'Người mua bấm xác nhận đã nhận đủ hàng/dịch vụ để giải ngân 100% giá trị món cho người bán, hoặc mở khiếu nại đóng băng nếu có sai lệch.',
    icon: CheckCircle2
  }
];

export default function KnosPayPage() {
  const navigate = useNavigate();
  const { user, isAdminAccount, unverifiedOrderLimit, knosPayFeeRate } = useStore();
  const [samplePrice, setSamplePrice] = useState(350000);

  const feeRate = Number(knosPayFeeRate) || 0.05;
  const feePercent = Math.round(feeRate * 100);

  const calc = useMemo(() => {
    const subtotal = Math.max(0, Math.round(Number(samplePrice) || 0));
    const fee = subtotal > 0 ? Math.max(2000, Math.round((subtotal * feeRate) / 1000) * 1000) : 0;
    const totalBuyerPays = subtotal + fee;
    const requiresVerify = subtotal > unverifiedOrderLimit;
    return { subtotal, fee, totalBuyerPays, requiresVerify };
  }, [samplePrice, feeRate, unverifiedOrderLimit]);

  return (
    <div className="w-full py-1 sm:py-2 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Quay lại</span>
        </button>
        <div className="flex items-center gap-2">
          <Link
            to="/help"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <span>Quy định &amp; FAQ</span>
          </Link>
          <Link
            to="/orders"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
          >
            <span>Đơn hàng của tôi</span>
          </Link>
        </div>
      </div>

      <section className="rounded-2xl bg-surface p-5 sm:p-8 shadow-[var(--shadow-sm)] space-y-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-positiveSoft px-3 py-1 text-xs font-medium text-positive">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Trung tâm An toàn &amp; Thanh toán trung gian KnosPay</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h1 className="text-xl sm:text-3xl font-medium tracking-[-0.02em] text-ink leading-tight">
              Giao dịch nội khu HSSV không lo chuyển khoản trước mất tiền
            </h1>
            <p className="text-xs sm:text-sm text-secondary leading-relaxed">
              KnosPay là cơ chế ký quỹ trung gian (Escrow) tùy chọn của UniCo với mức phí minh bạch{' '}
              <span className="font-mono font-medium text-ink">{feePercent}%</span>. Tiền của người mua được giữ an toàn cho tới khi nhận đúng đồ 2hand, sản phẩm DIY hoặc file dịch vụ như cam kết.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                to="/profile?section=verify"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
              >
                <BadgeCheck className="h-4 w-4" strokeWidth={1.7} />
                <span>{user?.verified ? 'Hồ sơ HSSV đã xác thực' : 'Xác thực HSSV ngay'}</span>
              </Link>
              <Link
                to="/"
                className="group inline-flex h-9 items-center gap-1.5 rounded-lg bg-surfaceAlt px-4 text-xs font-medium text-ink transition-colors"
              >
                <span>Khám phá chợ UniCo</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-unslop group-hover:translate-x-1" strokeWidth={1.7} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-1">
              <div className="text-[11px] text-muted">Phí bảo vệ KnosPay</div>
              <div className="font-mono text-2xl font-medium text-positive">{feePercent}%</div>
              <div className="text-[11px] text-secondary">Áp dụng khi chọn giữ tiền trung gian</div>
            </div>
            <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-1">
              <div className="text-[11px] text-muted">Hạn mức chưa xác thực</div>
              <div className="font-mono text-lg sm:text-xl font-medium text-ink">
                {unverifiedOrderLimit.toLocaleString('vi-VN')}₫
              </div>
              <div className="text-[11px] text-secondary">Bảo vệ cộng đồng khỏi đơn ảo</div>
            </div>
            <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-1">
              <div className="text-[11px] text-muted">Giải ngân người bán</div>
              <div className="font-mono text-2xl font-medium text-ink">100%</div>
              <div className="text-[11px] text-secondary">Nhận trọn giá trị niêm yết</div>
            </div>
            <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-1">
              <div className="text-[11px] text-muted">Xử lý sinh trắc eKYC</div>
              <div className="text-lg sm:text-xl font-medium text-positive">Tại máy</div>
              <div className="text-[11px] text-secondary">Không lưu ảnh webcam lên server</div>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" strokeWidth={1.7} />
          <h2 className="text-base font-medium text-ink">4 bước vận hành của KnosPay Escrow</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-2xl bg-surface p-4 sm:p-5 space-y-3 shadow-[var(--shadow-sm)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surfaceAlt text-ink">
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </div>
                  <span className="font-mono text-xs font-medium text-muted">BƯỚC {item.step}</span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                  <p className="text-xs text-secondary leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 rounded-2xl bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-accent" strokeWidth={1.7} />
            <h2 className="text-base font-medium text-ink">Ước tính phí bảo vệ KnosPay</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-secondary">
              Nhập giá trị đơn hàng dự kiến (VNĐ)
            </label>
            <DissolveInput
              type="number"
              min="0"
              step="10000"
              value={samplePrice}
              onChange={(e) => setSamplePrice(e.target.value)}
              onClear={() => setSamplePrice('')}
              placeholder="Nhập số tiền (VNĐ)"
              ariaLabel="Giá trị đơn hàng dự kiến"
              shellClassName="h-10 w-full rounded-lg bg-surfaceAlt px-3"
              inputClassName="font-mono text-sm text-ink"
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSamplePrice(amt)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors ${
                    Number(samplePrice) === amt
                      ? 'bg-accentSoft text-ink font-medium'
                      : 'bg-surfaceAlt/60 text-secondary'
                  }`}
                >
                  {amt.toLocaleString('vi-VN')}₫
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-secondary">Giá trị hàng hóa / dịch vụ</span>
              <NumberPopIn
                value={calc.subtotal.toLocaleString('vi-VN')}
                suffix="₫"
                className="font-medium text-ink"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary">Phí ký quỹ KnosPay ({feePercent}%)</span>
              <NumberPopIn
                value={calc.fee.toLocaleString('vi-VN')}
                prefix="+"
                suffix="₫"
                className="font-medium text-positive"
              />
            </div>
            <div className="pt-2.5 flex items-center justify-between text-sm">
              <span className="font-medium text-ink">Tổng người mua thanh toán</span>
              <NumberPopIn
                value={calc.totalBuyerPays.toLocaleString('vi-VN')}
                suffix="₫"
                className="font-semibold text-ink"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-secondary">
              <span>Người bán nhận sau khi giải ngân</span>
              <NumberPopIn
                value={calc.subtotal.toLocaleString('vi-VN')}
                suffix="₫ (100%)"
                className="font-medium text-positive"
              />
            </div>
          </div>

          <div
            className={`flex items-start gap-2 rounded-xl px-3.5 py-3 text-xs transition-colors duration-200 ${
              calc.requiresVerify
                ? 'bg-warningSoft/70 text-warning'
                : 'bg-positiveSoft/70 text-positive'
            }`}
          >
            {calc.requiresVerify ? (
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.7} />
            ) : (
              <SuccessCheck size={16} className="mt-0.5"/>
            )}
            <BlurTextSwap
              swapKey={calc.requiresVerify ? 'verify-req' : 'verify-ok'}
              text={
                calc.requiresVerify
                  ?`Đơn vượt hạn mức ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫ — yêu cầu tài khoản đã xác thực HSSV để đặt mua.`
                  :`Đơn nằm trong hạn mức ${unverifiedOrderLimit.toLocaleString('vi-VN')}₫ — cả tài khoản cơ bản lẫn HSSV xác thực đều có thể đặt mua.`
              }
              className="leading-relaxed"
            />
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-surface p-5 sm:p-6 space-y-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-accent" strokeWidth={1.7} />
            <h2 className="text-base font-medium text-ink">So sánh phương thức thanh toán</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-muted">
                  <th className="py-2.5 pr-3 font-medium">Tiêu chí</th>
                  <th className="py-2.5 px-3 font-medium">Trực tiếp / COD</th>
                  <th className="py-2.5 pl-3 font-medium text-positive">KnosPay Escrow</th>
                </tr>
              </thead>
              <tbody className="space-y-2 text-secondary">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-ink">Phí dịch vụ</td>
                  <td className="py-2.5 px-3 font-mono">0%</td>
                  <td className="py-2.5 pl-3 font-mono text-positive">{feePercent}%</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-ink">Giữ tiền trung gian</td>
                  <td className="py-2.5 px-3">Không</td>
                  <td className="py-2.5 pl-3 text-ink font-medium">Có, đóng băng tới khi nhận</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-ink">Trọng tài tranh chấp</td>
                  <td className="py-2.5 px-3">Tự thỏa thuận</td>
                  <td className="py-2.5 pl-3 text-ink font-medium">Có hỗ trợ hoàn tiền 100%</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-ink">Phù hợp nhất</td>
                  <td className="py-2.5 px-3">Đồ nhỏ gặp mặt cổng trường</td>
                  <td className="py-2.5 pl-3">Đồ điện tử, dịch vụ online, đặt cọc DIY</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="rounded-xl bg-surfaceAlt/60 p-4 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-ink">
              <Scale className="h-4 w-4 text-warning" strokeWidth={1.7} />
              <span>Quy trình phân xử tranh chấp minh bạch</span>
            </div>
            <p className="text-secondary leading-relaxed">
              Nếu sản phẩm không đúng mô tả hoặc dịch vụ trễ hạn cam kết, người mua bấm{' '}
              <span className="font-medium text-ink">Mở khiếu nại KnosPay</span> ngay trong trang chi tiết đơn hàng. Hệ thống lập tức đóng băng dòng tiền để Trọng tài UniCo đối chiếu bằng chứng và quyết định hoàn tiền 100% hoặc giải ngân.
            </p>
            <div className="pt-1">
              {isAdminAccount ? (
                <Link to="/admin?tab=disputes" className="font-medium text-accent hover:underline">
                  Mở bảng Trọng tài &amp; Kiểm duyệt →
                </Link>
              ) : (
                <Link to="/orders" className="font-medium text-accent hover:underline">
                  Theo dõi đơn hàng &amp; trạng thái KnosPay →
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
