import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { getSchoolTheme } from '../data/schoolThemes';

export default function SchoolLogoBadge({ school, size = 'sm', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = getSchoolTheme(school);

  const sizeClass =
    size === 'xs'
      ? 'h-4 w-4 rounded-full p-[1.5px]'
      : size === 'md'
        ? 'h-5 w-5 rounded-full p-[1.5px]'
        : 'h-[18px] w-[18px] rounded-full p-[1.5px]';

  const iconClass = size === 'xs' ? 'h-3.5 w-3.5' : size === 'md' ? 'h-4 w-4' : 'h-4 w-4';

  if (!theme?.logo || imgFailed) {
    return <MapPin className={`${iconClass} shrink-0 ${className}`} strokeWidth={1.5} />;
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] ring-1 ring-black/10 dark:ring-white/15 overflow-hidden ${sizeClass} ${className}`}
    >
      <img
        src={theme.logo}
        alt={`Logo ${school}`}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-contain"
      />
    </span>
  );
}
