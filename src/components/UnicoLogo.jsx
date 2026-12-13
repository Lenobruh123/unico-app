export default function UnicoLogo({ variant = 'full', className = 'h-7' }) {
  if (variant === 'mark') {
    return (
      <svg
        viewBox="0 0 132 108"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-auto text-ink ${className}`}
        aria-label="Unico"
      >
        <rect x="29.5" y="9" width="25" height="90" rx="12.5" transform="rotate(-30 42 54)" fill="currentColor" />
        <circle cx="78" cy="44" r="13.5" fill="#FBB040" />
        <circle cx="114" cy="44" r="13.5" fill="#8CD64F" />
        <circle cx="96" cy="76" r="13.5" fill="#F57B7B" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 430 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-auto text-ink ${className}`}
      aria-label="Unico"
    >
      <rect x="29.5" y="9" width="25" height="90" rx="12.5" transform="rotate(-30 42 54)" fill="currentColor" />
      <circle cx="78" cy="44" r="13.5" fill="#FBB040" />
      <circle cx="114" cy="44" r="13.5" fill="#8CD64F" />
      <circle cx="96" cy="76" r="13.5" fill="#F57B7B" />
      <path d="M146 18H161V62C161 71.5 168 78.5 177 78.5C186 78.5 193 71.5 193 62V18H208V62C208 80 194.5 93.5 177 93.5C159.5 93.5 146 80 146 62V18Z" fill="currentColor" />
      <path d="M221 39H235.5V46.5C239.5 41 245.5 38 253 38C265.5 38 274 47 274 61.5V92H259V63.5C259 55.5 254.5 51 247.5 51C240.5 51 236 55.5 236 63.5V92H221V39Z" fill="currentColor" />
      <rect x="286.5" y="15" width="16" height="15" fill="currentColor" />
      <rect x="287" y="39" width="15" height="53" fill="currentColor" />
      <path d="M361.6 47.2L351.2 56.5A13.75 13.75 0 1 0 351.2 75L361.6 84.3A27.75 27.75 0 1 1 361.6 47.2Z" fill="currentColor" />
      <path fillRule="evenodd" clipRule="evenodd" d="M396.75 38A27.75 27.75 0 1 0 396.75 93.5A27.75 27.75 0 1 0 396.75 38ZM396.75 52A13.75 13.75 0 1 1 396.75 79.5A13.75 13.75 0 1 1 396.75 52Z" fill="currentColor" />
    </svg>
  );
}
