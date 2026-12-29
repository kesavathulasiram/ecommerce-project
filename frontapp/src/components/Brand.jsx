import { useId } from "react";
import "./Brand.css";

/**
 * The SKP monogram: a metallic gold shopping bag with the letters SKP on it.
 * Pure SVG, no image request. Gradient IDs are unique per instance so several
 * monograms (navbar, drawer, footer) can live on the same page.
 */
export const Monogram = ({ size = 40 }) => {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      className="skp-monogram"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="SKP"
    >
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="0.35" stopColor="#ffd44d" />
          <stop offset="0.7" stopColor="#f5ad00" />
          <stop offset="1" stopColor="#c98700" />
        </linearGradient>
        <linearGradient id={`${uid}-handle`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a0" />
          <stop offset="1" stopColor="#b97a00" />
        </linearGradient>
      </defs>

      <path
        d="M11 25 H53 L57 58 Q57.4 61 54.4 61 H9.6 Q6.6 61 7 58 Z"
        fill={`url(#${uid}-body)`}
        stroke="#fff3c2"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M11.8 27 H52.2"
        stroke="#fffbe6"
        strokeOpacity="0.7"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M22 25 V17 Q22 8 32 8 Q42 8 42 17 V25"
        fill="none"
        stroke={`url(#${uid}-handle)`}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <text
        x="32"
        y="47"
        textAnchor="middle"
        fontFamily="Inter, Arial, sans-serif"
        fontWeight="900"
        fontSize="16.5"
        letterSpacing="0.6"
        fill="#06122d"
      >
        SKP
      </text>
    </svg>
  );
};

/** Monogram + "SKP SHOPPING" wordmark. tone="light" is for dark backgrounds, tone="dark" for light ones. */
const Brand = ({ tone = "light", size = 40 }) => (
  <span className={`skp-brand skp-brand-${tone}`}>
    <Monogram size={size} />
    <span className="skp-wordmark">
      <strong>SKP SHOPPING</strong>
      <small>Quality · Trust · Value</small>
    </span>
  </span>
);

export default Brand;
