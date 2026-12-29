import { useId } from "react";

/**
 * The site's search icon: a gold magnifier with a soft blue lens, drawn in SVG so it stays sharp at any size.
 * Its motion (hover tilt, focus pulse, click ripple) lives in shop.css. It has no behaviour of its own.
 */
const SearchGlyph = ({ size = 18, className = "" }) => {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      className={`skp-search-glyph ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="0.5" stopColor="#ffd44d" />
          <stop offset="1" stopColor="#c98700" />
        </linearGradient>
        <radialGradient id={`${uid}-lens`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#9bd4ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0.08" />
        </radialGradient>
      </defs>
      <circle
        className="skp-search-lens"
        cx="10.5"
        cy="10.5"
        r="6.8"
        fill={`url(#${uid}-lens)`}
        stroke={`url(#${uid}-gold)`}
        strokeWidth="2"
      />
      <path
        className="skp-search-glint"
        d="M7.2 9.1a3.5 3.5 0 0 1 2.4-2.5"
        fill="none"
        stroke="#fff6cf"
        strokeOpacity="0.9"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        className="skp-search-handle"
        d="M15.7 15.7 21 21"
        stroke={`url(#${uid}-gold)`}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
};

export default SearchGlyph;
