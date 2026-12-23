import { AlertCircle } from 'lucide-react';

export function FieldError({ message, className = '' }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={`mt-1.5 flex items-start gap-1.5 text-[11px] font-medium leading-snug text-[#D94848] dark:text-[#FF8A8A] ${className}`}
    >
      <AlertCircle className="mt-[1px] h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
      <span>{message}</span>
    </p>
  );
}

export function FormErrorBanner({ message, className = '' }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-xl border border-[#E05252]/25 bg-[#E05252]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#C63838] dark:text-[#FF9A9A] ${className}`}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.85} />
      <span>{message}</span>
    </div>
  );
}

export default FieldError;
