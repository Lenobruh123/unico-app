import { Link } from 'react-router-dom';
import { Globe } from 'lucide-react';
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

const PAYMENT_LOGOS = [
  { name: 'Visa', src: './partners/visa.svg', imgClass: 'max-h-[15px] max-w-[44px]' },
  { name: 'Mastercard', src: './partners/mastercard.svg', imgClass: 'max-h-[21px] max-w-[42px]' },
  { name: 'JCB', src: './partners/jcb.svg', imgClass: 'max-h-[20px] max-w-[38px]' },
  { name: 'VietQR', src: './partners/vietqr.svg', imgClass: 'max-h-[18px] max-w-[52px]' },
  { name: 'MoMo', src: './partners/momo.svg', imgClass: 'max-h-[22px] max-w-[22px]' },
  { name: 'ZaloPay', src: './partners/zalopay.svg', imgClass: 'max-h-[17px] max-w-[56px]' }
];

const LOGISTICS_LOGOS = [
  { name: 'GrabExpress', src: './partners/grab.svg', imgClass: 'max-h-[16px] max-w-[46px]' },
  { name: 'Ahamove', src: './partners/ahamove.svg', imgClass: 'max-h-[14px] max-w-[54px]' },
  { name: 'Giao Hàng Nhanh', src: './partners/ghn.png', imgClass: 'max-h-[18px] max-w-[52px]' },
  { name: 'Viettel Post', src: './partners/viettelpost.svg', imgClass: 'max-h-[18px] max-w-[50px]' },
  { name: 'J&T Express', src: './partners/jnt.svg', imgClass: 'max-h-[13px] max-w-[52px]' },
  { name: 'Vietnam Post', src: './partners/vnpost.png', imgClass: 'max-h-[20px] max-w-[50px]' }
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

function PartnerLogoTile({ name, src, imgClass }) {
  return (
    <div
      title={name}
      className="flex h-[34px] items-center justify-center rounded-[4px] bg-white px-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.12)] ring-1 ring-black/5"
    >
      <img
        src={src}
        alt={name}
        loading="lazy"
        className={`w-auto object-contain ${imgClass}`}
      />
    </div>
  );
}

export default function Footer({ isMobile = false, isAuthenticated = false }) {
  return (
    <footer className="mt-12 border-t border-borderSubtle bg-surface/95 text-secondary backdrop-blur-sm antialiased">
      {/* Upper 5-column directory */}
      <div className="mx-auto max-w-6xl 3xl:max-w-[90rem] 4xl:max-w-[96rem] px-4 sm:px-6 3xl:px-8 pt-10 pb-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {/* Col 1: Chăm sóc người dùng */}
          <div>
            <h3 className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-ink">
              Chăm sóc người dùng
            </h3>
            <ul className="space-y-2 text-[13px] leading-snug">
              {CUSTOMER_SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-muted hover:text-ink transition-colors duration-150"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2: Về UniCo */}
          <div>
            <h3 className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-ink">
              Về UniCo
            </h3>
            <ul className="space-y-2 text-[13px] leading-snug">
              {ABOUT_UNICO_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-muted hover:text-ink transition-colors duration-150"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              {isAuthenticated && (
                <li>
                  <Link
                    to="/admin"
                    className="text-muted hover:text-ink transition-colors duration-150"
                  >
                    Kiểm duyệt Admin
                  </Link>
                </li>
              )}
            </ul>
          </div>

          {/* Col 3: Thanh toán & Giao nhận (Real brand logos) */}
          <div className="col-span-2 sm:col-span-1">
            <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.05em] text-ink">
              Thanh toán
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_LOGOS.map((item) => (
                <PartnerLogoTile key={item.name} {...item} />
              ))}
            </div>

            <h3 className="mt-6 mb-3 text-[12px] font-semibold uppercase tracking-[0.05em] text-ink">
              Đơn vị vận chuyển
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {LOGISTICS_LOGOS.map((item) => (
                <PartnerLogoTile key={item.name} {...item} />
              ))}
            </div>
          </div>

          {/* Col 4: Theo dõi UniCo */}
          <div>
            <h3 className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-ink">
              Theo dõi UniCo
            </h3>
            <ul className="space-y-2.5 text-[13px] leading-snug">
              <li>
                <span className="inline-flex items-center gap-2.5 text-muted">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.879V14.89h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.989C18.343 21.129 22 16.99 22 12Z" />
                  </svg>
                  <span>Facebook</span>
                </span>
              </li>
              <li>
                <span className="inline-flex items-center gap-2.5 text-muted">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Instagram</span>
                </span>
              </li>
              <li>
                <span className="inline-flex items-center gap-2.5 text-muted">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1 0-5.78c.27 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.3 6.34 6.34 0 0 0 9.49 21.64a6.34 6.34 0 0 0 6.34-6.34V8.81a8.26 8.26 0 0 0 4.76 1.5V6.87a4.86 4.86 0 0 1-1-.18Z" />
                  </svg>
                  <span>TikTok</span>
                </span>
              </li>
              <li>
                <a
                  href="https://github.com/Lenobruh123/unico-app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-muted hover:text-ink transition-colors"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true">
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                  </svg>
                  <span>GitHub</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Truy cập nhanh / Tải ứng dụng */}
          <div className="col-span-2 sm:col-span-2 lg:col-span-1">
            <h3 className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-ink">
              Truy cập UniCo
            </h3>
            <div className="flex items-start gap-2.5">
              <a
                href="https://lenobruh123.github.io/unico-app/"
                target="_blank"
                rel="noopener noreferrer"
                title="Quét mã QR để mở UniCo trên điện thoại"
                className="shrink-0 rounded-[4px] bg-white p-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.12)] ring-1 ring-black/5"
              >
                <img
                  src="./unico-qr.svg"
                  alt="Mã QR truy cập UniCo"
                  className="block h-[76px] w-[76px]"
                  loading="lazy"
                />
              </a>
              <div className="flex flex-col gap-1.5 shrink-0">
                <a
                  href="https://lenobruh123.github.io/unico-app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-[26px] items-center gap-1.5 rounded-[4px] bg-white px-2 text-[11px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.1)] ring-1 ring-black/5 hover:opacity-90 transition-opacity"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.8} />
                  <span className="truncate">Web App</span>
                </a>
                <div
                  title="Phiên bản iOS đang phát triển"
                  className="flex h-[26px] items-center gap-1.5 rounded-[4px] bg-white px-2 text-[11px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.1)] ring-1 ring-black/5 opacity-85"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.85-1.01 2.96 1.08.08 2.16-.53 2.83-1.34Z" />
                  </svg>
                  <span className="truncate">App Store</span>
                </div>
                <div
                  title="Phiên bản Android đang phát triển"
                  className="flex h-[26px] items-center gap-1.5 rounded-[4px] bg-white px-2 text-[11px] font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.1)] ring-1 ring-black/5 opacity-85"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true">
                    <path d="M3.61 1.814L13.793 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .61-.92Zm10.89 10.893 2.302 2.302-10.937 6.333 8.635-8.635Zm3.199-3.198 2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.493-2.491ZM5.864 2.658 16.8 8.99l-2.302 2.302-8.634-8.634Z" />
                  </svg>
                  <span className="truncate">Google Play</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle divider: copyright & Hanoi coverage */}
        <div className="mt-8 flex flex-col gap-2.5 border-t border-borderSubtle pt-5 text-[12px] text-muted lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <p className="shrink-0 whitespace-nowrap">© 2026 UniCo. Tất cả các quyền được bảo lưu.</p>
          <div className="flex flex-wrap items-center gap-y-1 text-[12px] lg:justify-end">
            <span className="mr-1.5 shrink-0 font-medium text-secondary">Khu vực hoạt động:</span>
            {HANOI_AREAS.map((area, idx) => (
              <span key={area} className="inline-flex items-center whitespace-nowrap">
                <Link to="/schools" className="hover:text-ink transition-colors">
                  {area}
                </Link>
                {idx < HANOI_AREAS.length - 1 && (
                  <span className="mx-1.5 text-muted/45" aria-hidden="true">
                    |
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom policy & brand section */}
      <div
        className={`border-t border-borderSubtle bg-surfaceAlt/70 dark:bg-canvas/55 pt-8 ${isMobile ? 'pb-[calc(5.75rem+env(safe-area-inset-bottom))]' : 'pb-10'}`}
      >
        <div className="mx-auto max-w-6xl 3xl:max-w-[90rem] 4xl:max-w-[96rem] px-4 sm:px-6 3xl:px-8">
          {/* Policy links */}
          <nav
            aria-label="Chính sách UniCo"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] font-medium uppercase tracking-[0.04em] text-secondary"
          >
            {POLICY_LINKS.map((item, idx) => (
              <span key={item.label} className="inline-flex items-center">
                <Link to={item.to} className="hover:text-ink transition-colors">
                  {item.label}
                </Link>
                {idx < POLICY_LINKS.length - 1 && (
                  <span className="ml-4 hidden text-muted/45 sm:inline" aria-hidden="true">
                    |
                  </span>
                )}
              </span>
            ))}
          </nav>

          {/* Brand & legal info (clean typography, zero pill boxes) */}
          <div className="mt-7 text-center space-y-2 text-[12.5px] leading-relaxed text-muted">
            <div className="flex items-center justify-center pb-1.5">
              <UnicoLogo variant="full" className="h-6" />
            </div>
            <p className="text-[13.5px] font-semibold text-ink">
              UniCo — Nền tảng Chợ nội khu 2hand, Dịch vụ HSSV &amp; DIY
            </p>
            <p>
              Địa chỉ: Số 20 phố Tùng Thiện, phường Tùng Thiện, Thành phố Hà Nội
            </p>
            <p>
              Chăm sóc người dùng: Email{' '}
              <a
                href="mailto:bund4utuong0t1836@gmail.com"
                className="font-medium text-secondary underline-offset-2 hover:text-ink hover:underline"
              >
                bund4utuong0t1836@gmail.com
              </a>{' '}
              · Hotline:{' '}
              <a
                href="tel:0337252187"
                className="font-medium text-secondary underline-offset-2 hover:text-ink hover:underline"
              >
                0337252187
              </a>{' '}
              /{' '}
              <a
                href="tel:0932798123"
                className="font-medium text-secondary underline-offset-2 hover:text-ink hover:underline"
              >
                0932798123
              </a>
            </p>
            <p>
              Founder: <span className="font-medium text-secondary">HuwngNF</span> · Co-Founder:{' '}
              <span className="font-medium text-secondary">Miith</span>
            </p>
            <p className="pt-1.5 text-[12px] text-muted/80">
              © 2026 - Bản quyền thuộc về UniCo Student Marketplace
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
