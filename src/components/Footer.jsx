import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, GraduationCap, Globe } from 'lucide-react';
import UnicoLogo from './UnicoLogo';

const CUSTOMER_SERVICE_LINKS = [
  { label: 'Trung tâm trợ giúp', to: '/help' },
  { label: 'Hướng dẫn mua hàng', to: '/help' },
  { label: 'Hướng dẫn đăng bán', to: '/sell/new' },
  { label: 'Thanh toán KnosPay', to: '/knospay' },
  { label: 'Giao nhận tại trường', to: '/schools' },
  { label: 'Trả hàng & Hoàn tiền', to: '/knospay' },
  { label: 'Bảo vệ người mua', to: '/knospay' },
  { label: 'Quản lý đơn hàng', to: '/orders' },
  { label: 'Hộp thư hỗ trợ', to: '/messages' }
];

const ABOUT_UNICO_LINKS = [
  { label: 'Giới thiệu về UniCo', to: '/help' },
  { label: 'Mạng lưới 18 trường học', to: '/schools' },
  { label: 'Kênh người bán', to: '/seller-center' },
  { label: 'Xác thực thẻ HSSV', to: '/profile?section=verify' },
  { label: 'Quy chế hoạt động', to: '/help' },
  { label: 'Chính sách bảo mật', to: '/help' },
  { label: 'Trung tâm An toàn KnosPay', to: '/knospay' },
  { label: 'Cộng đồng nội khu Hà Nội', to: '/schools' }
];

const HANOI_AREAS = [
  'Cầu Giấy',
  'Đống Đa',
  'Hai Bà Trưng',
  'Thanh Xuân',
  'Ba Đình',
  'Hoàn Kiếm',
  'Sơn Tây',
  'Hòa Lạc'
];

const POLICY_LINKS = [
  { label: 'Chính sách bảo mật', to: '/help' },
  { label: 'Quy chế hoạt động', to: '/help' },
  { label: 'Chính sách giao nhận', to: '/schools' },
  { label: 'Chính sách trả hàng và hoàn tiền', to: '/knospay' }
];

function PaymentBadge({ children, title }) {
  return (
    <div
      title={title}
      className="flex h-8 items-center justify-center rounded-md border border-borderSubtle/80 bg-white px-1.5 text-[10.5px] font-bold tracking-tight shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:bg-surfaceAlt/90 dark:border-borderSubtle select-none"
    >
      {children}
    </div>
  );
}

export default function Footer({ isMobile = false, isAuthenticated = false }) {
  return (
    <footer className="mt-10 border-t border-borderSubtle bg-surface/95 text-secondary backdrop-blur-sm">
      {/* Upper 5-column directory */}
      <div className="mx-auto max-w-6xl 3xl:max-w-[90rem] 4xl:max-w-[96rem] px-4 sm:px-6 3xl:px-8 pt-10 pb-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {/* Col 1: Chăm sóc người dùng */}
          <div>
            <h3 className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              Chăm sóc người dùng
            </h3>
            <ul className="space-y-2 text-[12px]">
              {CUSTOMER_SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-muted hover:text-accent transition-colors duration-150"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2: Về UniCo */}
          <div>
            <h3 className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              Về UniCo
            </h3>
            <ul className="space-y-2 text-[12px]">
              {ABOUT_UNICO_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-muted hover:text-accent transition-colors duration-150"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              {isAuthenticated && (
                <li>
                  <Link
                    to="/admin"
                    className="text-muted hover:text-accent transition-colors duration-150"
                  >
                    Kiểm duyệt Admin
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Col 3: Thanh toán & Giao nhận */}
          <div className="col-span-2 sm:col-span-1">
            <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-ink">
              Thanh toán
            </h3>
            <div className="grid grid-cols-3 gap-1.5">
              <PaymentBadge title="Thanh toán trung gian KnosPay Escrow">
                <span className="text-emerald-600 dark:text-emerald-400">KnosPay</span>
              </PaymentBadge>
              <PaymentBadge title="Chuyển khoản VietQR">
                <span className="text-[#1E3A8A] dark:text-sky-300">Viet</span>
                <span className="text-[#DC2626] dark:text-rose-400">QR</span>
              </PaymentBadge>
              <PaymentBadge title="Chuyển khoản ngân hàng NAPAS 24/7">
                <span className="text-[#0066B3] dark:text-sky-400">na</span>
                <span className="text-[#00A651] dark:text-emerald-400">pas</span>
              </PaymentBadge>
              <PaymentBadge title="Ví điện tử MoMo">
                <span className="text-[#A50064] dark:text-pink-400">MoMo</span>
              </PaymentBadge>
              <PaymentBadge title="Ví điện tử ZaloPay">
                <span className="text-[#0068FF] dark:text-blue-400">ZaloPay</span>
              </PaymentBadge>
              <PaymentBadge title="Thanh toán tiền mặt trực tiếp tại trường">
                <span className="text-amber-600 dark:text-amber-400">COD</span>
              </PaymentBadge>
            </div>

            <h3 className="mt-5 mb-3 text-[11px] font-bold uppercase tracking-wider text-ink">
              Giao nhận
            </h3>
            <div className="grid grid-cols-3 gap-1.5">
              <PaymentBadge title="Giao nhận trực tiếp tại cổng trường">
                <span className="text-[9.5px] text-teal-700 dark:text-teal-300">Cổng trường</span>
              </PaymentBadge>
              <PaymentBadge title="Hẹn giao trong khuôn viên trường">
                <span className="text-[10px] text-indigo-600 dark:text-indigo-300">Nội khu</span>
              </PaymentBadge>
              <PaymentBadge title="Giao nhanh GrabExpress">
                <span className="text-[10px] text-[#00B14F] dark:text-emerald-400">Grab</span>
              </PaymentBadge>
              <PaymentBadge title="Giao nội thành Ahamove">
                <span className="text-[9.5px] text-[#F26522] dark:text-orange-400">Ahamove</span>
              </PaymentBadge>
              <PaymentBadge title="Giao nhanh beDelivery">
                <span className="inline-flex items-center gap-0.5 text-slate-900 dark:text-slate-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
                  be
                </span>
              </PaymentBadge>
              <PaymentBadge title="Gửi bưu cục Viettel Post">
                <span className="text-[9.5px] text-[#EE0033] dark:text-rose-400">Viettel</span>
              </PaymentBadge>
            </div>
          </div>

          {/* Col 4: Theo dõi UniCo */}
          <div>
            <h3 className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              Theo dõi UniCo
            </h3>
            <ul className="space-y-2.5 text-[12px]">
              <li>
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-muted hover:text-ink transition-colors"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-ink/80 text-canvas text-[10px] font-bold">
                    f
                  </span>
                  <span>Facebook</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-muted hover:text-ink transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-4 w-4 shrink-0 text-ink/80"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Instagram</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.tiktok.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-muted hover:text-ink transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-4 w-4 shrink-0 text-ink/80"
                    aria-hidden="true"
                  >
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78c.27 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.3 6.34 6.34 0 0 0 9.49 21.64a6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5V6.87a4.86 4.86 0 0 1-1-.18Z" />
                  </svg>
                  <span>TikTok</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Lenobruh123/unico-app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-muted hover:text-ink transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="h-4 w-4 shrink-0 text-ink/80"
                    aria-hidden="true"
                  >
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                  </svg>
                  <span>GitHub</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Truy cập nhanh / Tải ứng dụng */}
          <div className="col-span-2 sm:col-span-2 lg:col-span-1">
            <h3 className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              Truy cập UniCo
            </h3>
            <div className="flex items-start gap-2.5">
              <a
                href="https://lenobruh123.github.io/unico-app/"
                target="_blank"
                rel="noopener noreferrer"
                title="Quét mã QR để mở UniCo trên điện thoại"
                className="shrink-0 rounded-md border border-borderSubtle bg-white p-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
              >
                <img
                  src="./unico-qr.svg"
                  alt="Mã QR truy cập UniCo"
                  className="block h-[76px] w-[76px]"
                  loading="lazy"
                />
              </a>
              <div className="flex flex-col gap-1.5 min-w-0 flex-1 max-w-[126px]">
                <a
                  href="https://lenobruh123.github.io/unico-app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-[26px] items-center gap-1.5 rounded-md border border-borderSubtle bg-white px-2 text-[10.5px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:border-accent/50 transition-colors dark:bg-surfaceAlt dark:text-ink"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.8} />
                  <span className="truncate">Web App</span>
                </a>
                <div
                  title="Phiên bản iOS đang phát triển"
                  className="flex h-[26px] items-center gap-1.5 rounded-md border border-borderSubtle bg-white px-2 text-[10.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:bg-surfaceAlt dark:text-secondary opacity-85"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.85-1.01 2.96 1.08.08 2.16-.53 2.83-1.34Z" />
                  </svg>
                  <span className="truncate">App Store</span>
                </div>
                <div
                  title="Phiên bản Android đang phát triển"
                  className="flex h-[26px] items-center gap-1.5 rounded-md border border-borderSubtle bg-white px-2 text-[10.5px] font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:bg-surfaceAlt dark:text-secondary opacity-85"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                    <path d="M3.61 1.814L13.793 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .61-.92Zm10.89 10.893 2.302 2.302-10.937 6.333 8.635-8.635Zm3.199-3.198 2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.493-2.491ZM5.864 2.658 16.8 8.99l-2.302 2.302-8.634-8.634Z" />
                  </svg>
                  <span className="truncate">Google Play</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle divider: copyright & Hanoi coverage */}
        <div className="mt-8 flex flex-col gap-3 border-t border-borderSubtle pt-5 text-[12px] text-muted lg:flex-row lg:items-center lg:justify-between">
          <p className="shrink-0">© 2026 UniCo. Tất cả các quyền được bảo lưu.</p>
          <div className="flex flex-wrap items-center gap-y-1 text-[11.5px]">
            <span className="mr-1.5 text-secondary font-medium">Khu vực hoạt động:</span>
            {HANOI_AREAS.map((area, idx) => (
              <span key={area} className="inline-flex items-center">
                <Link
                  to="/schools"
                  className="hover:text-accent transition-colors"
                >
                  {area}
                </Link>
                {idx < HANOI_AREAS.length - 1 && (
                  <span className="mx-2 text-borderStrong" aria-hidden="true">
                    |
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom tinted policy & brand section */}
      <div
        className={`border-t border-borderSubtle/70 bg-surfaceAlt/70 dark:bg-canvas/55 pt-8 ${isMobile ? 'pb-[calc(5.75rem+env(safe-area-inset-bottom))]' : 'pb-10'}`}
      >
        <div className="mx-auto max-w-6xl 3xl:max-w-[90rem] 4xl:max-w-[96rem] px-4 sm:px-6 3xl:px-8">
          {/* Policy links */}
          <nav
            aria-label="Chính sách UniCo"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium uppercase tracking-wide text-muted"
          >
            {POLICY_LINKS.map((item, idx) => (
              <span key={item.label} className="inline-flex items-center">
                <Link to={item.to} className="hover:text-ink transition-colors">
                  {item.label}
                </Link>
                {idx < POLICY_LINKS.length - 1 && (
                  <span className="ml-4 hidden text-borderStrong sm:inline" aria-hidden="true">
                    |
                  </span>
                )}
              </span>
            ))}
          </nav>

          {/* Trust badges */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <Link
              to="/profile?section=verify"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>Xác thực thẻ HSSV</span>
            </Link>
            <Link
              to="/knospay"
              className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 transition-colors"
            >
              <Lock className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>Bảo vệ KnosPay Escrow</span>
            </Link>
            <Link
              to="/schools"
              className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accentSoft/60 px-3.5 py-1.5 text-[11px] font-semibold text-accent hover:bg-accentSoft transition-colors"
            >
              <GraduationCap className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>18 Trường THPT &amp; ĐH Hà Nội</span>
            </Link>
          </div>

          {/* Organization & legal text */}
          <div className="mt-5 text-center space-y-1.5 text-[11.5px] leading-relaxed text-muted">
            <div className="flex items-center justify-center pb-1">
              <UnicoLogo variant="full" className="h-5 opacity-90" />
            </div>
            <p className="font-medium text-secondary">
              UniCo — Nền tảng Chợ nội khu 2hand, Dịch vụ HSSV &amp; DIY
            </p>
            <p>
              Địa chỉ: Số 20 phố Tùng Thiện, phường Tùng Thiện, Thành phố Hà Nội
            </p>
            <p>
              Chăm sóc người dùng: Email{' '}
              <a
                href="mailto:bund4utuong0t1836@gmail.com"
                className="text-secondary underline-offset-2 hover:text-accent hover:underline"
              >
                bund4utuong0t1836@gmail.com
              </a>{' '}
              · Hotline:{' '}
              <a
                href="tel:0337252187"
                className="text-secondary underline-offset-2 hover:text-accent hover:underline"
              >
                0337252187
              </a>{' '}
              /{' '}
              <a
                href="tel:0932798123"
                className="text-secondary underline-offset-2 hover:text-accent hover:underline"
              >
                0932798123
              </a>
            </p>
            <p>
              Founder: <span className="font-medium text-secondary">HuwngNF</span> · Co-Founder:{' '}
              <span className="font-medium text-secondary">Miith</span>
            </p>
            <p className="pt-1 text-[11px] text-muted/80">
              © 2026 - Bản quyền thuộc về UniCo Student Marketplace
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
