import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, HelpCircle, School } from 'lucide-react';
import UnicoLogo from '../components/UnicoLogo';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-[100svh] w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl bg-surface p-8 sm:p-12 text-center shadow-[var(--shadow-float)] space-y-5">
        <div className="flex justify-center">
          <UnicoLogo variant="mark" className="h-10 text-ink" />
        </div>
        <div className="space-y-2">
          <div className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-ink tabular-nums">
            404
          </div>
          <h1 className="text-lg sm:text-xl font-medium text-ink">
            Không tìm thấy trang bạn yêu cầu
          </h1>
          <p className="mx-auto max-w-md text-xs sm:text-sm leading-relaxed text-secondary">
            Đường dẫn có thể đã thay đổi, tin đăng đã được gỡ hoặc bạn nhập nhầm địa chỉ. Quay lại chợ UniCo để tiếp tục khám phá nhé.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-surfaceAlt px-4 text-xs font-medium text-ink hover:bg-accentSoft transition-colors"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
            <span>Quay lại</span>
          </button>
          <Link
            to="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-5 text-xs font-medium text-white hover:bg-accentHover dark:bg-ink dark:text-canvas transition-colors"
          >
            <Compass className="h-4 w-4" strokeWidth={1.6} />
            <span>Về Trang chủ</span>
          </Link>
          <Link
            to="/schools"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-surfaceAlt px-4 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <School className="h-4 w-4" strokeWidth={1.6} />
            <span>Khám phá theo Trường</span>
          </Link>
          <Link
            to="/help"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-surfaceAlt px-4 text-xs font-medium text-secondary hover:text-ink transition-colors"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={1.6} />
            <span>Hỏi đáp</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
