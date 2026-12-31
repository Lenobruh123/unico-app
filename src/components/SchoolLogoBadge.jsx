import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { getSchoolTheme } from '../data/schoolThemes';

export default function SchoolLogoBadge({ school, size = 'sm', className = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = getSchoolTheme(school);

  useEffect(() => {
    setImgFailed(false);
  }, [theme?.logo]);

  const sizeClass =
    size === 'xs'
      ? 'h-4 w-4'
      : size === 'md'
        ? 'h-5 w-5'
        : 'h-[18px] w-[18px]';

  const iconClass = size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  if (!theme?.logo || imgFailed) {
    return <MapPin className={`${iconClass} shrink-0 ${className}`} strokeWidth={1.5} />;
  }

  return (
    <img
      src={theme.logo}
      alt={`Logo ${school}`}
      loading="lazy"
      onError={() => setImgFailed(true)}
      className={`shrink-0 object-contain ${sizeClass} ${className}`}
    />
  );
}
