import { useId } from "react";

/* Simple, glossy illustrations for the category cards. `kind` is one of:
   electronics | fashion | shoes | accessories | bag (default). */

const CategoryArt = ({ kind = "bag" }) => {
  const uid = useId().replace(/:/g, "");
  const g = (name) => `url(#${uid}-${name})`;

  const defs = (
    <defs>
      <linearGradient id={`${uid}-silver`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f4f8ff" />
        <stop offset="0.5" stopColor="#8fa7d6" />
        <stop offset="1" stopColor="#dbe6ff" />
      </linearGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff6cf" />
        <stop offset="0.45" stopColor="#ffd44d" />
        <stop offset="1" stopColor="#c98700" />
      </linearGradient>
      <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#8cc8ff" />
        <stop offset="0.5" stopColor="#2f6fe6" />
        <stop offset="1" stopColor="#14307e" />
      </linearGradient>
      <linearGradient id={`${uid}-screen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#9bd4ff" />
        <stop offset="0.5" stopColor="#2563eb" />
        <stop offset="1" stopColor="#0b1d4a" />
      </linearGradient>
      <linearGradient id={`${uid}-violet`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c4b5fd" />
        <stop offset="1" stopColor="#4c1d95" />
      </linearGradient>
    </defs>
  );

  let body;

  if (kind === "electronics") {
    body = (
      <>
        <ellipse cx="48" cy="80" rx="36" ry="5" fill="#000" opacity="0.5" />
        <rect x="19" y="20" width="58" height="38" rx="6" fill="#0b1d4a" stroke={g("silver")} strokeWidth="2.5" />
        <rect x="25" y="26" width="46" height="26" rx="2.5" fill={g("screen")} />
        <path d="M30 46 L44 32 L52 40 L62 30" stroke="#e6f4ff" strokeOpacity="0.55" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M12 62 H84 L79 71 Q78 73 75 73 H21 Q18 73 17 71 Z" fill={g("silver")} />
        <rect x="41" y="62" width="14" height="3" rx="1.5" fill="#1e3a8a" opacity="0.6" />
      </>
    );
  } else if (kind === "fashion") {
    body = (
      <>
        <ellipse cx="48" cy="88" rx="30" ry="4" fill="#000" opacity="0.45" />
        <path d="M40 14 H56 L60 26 Q60 34 62 40 L81 84 Q48 93 15 84 L34 40 Q36 34 36 26 Z" fill={g("blue")} />
        <path d="M40 14 H56 L58 22 Q48 27 38 22 Z" fill="#0b1d4a" opacity="0.4" />
        <path d="M36 50 H60" stroke={g("gold")} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M44 28 Q48 38 46 56" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M24 84 Q48 89 72 84" stroke="#9bd4ff" strokeOpacity="0.5" strokeWidth="1.5" fill="none" />
      </>
    );
  } else if (kind === "shoes") {
    body = (
      <>
        <ellipse cx="48" cy="80" rx="38" ry="5" fill="#000" opacity="0.5" />
        <path d="M12 60 Q13 40 32 40 L46 46 Q56 50 64 40 Q73 36 81 46 Q86 52 82 62 H12 Z" fill={g("violet")} />
        <path d="M11 62 H85 Q87 72 81 74 H15 Q9 72 11 62 Z" fill={g("gold")} />
        <path d="M38 46 L46 54 M46 46 L54 54" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M18 52 Q30 46 42 49" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </>
    );
  } else if (kind === "accessories") {
    body = (
      <>
        <ellipse cx="48" cy="86" rx="32" ry="4" fill="#000" opacity="0.45" />
        <path d="M22 60 V46 Q22 16 48 16 Q74 16 74 46 V60" fill="none" stroke={g("silver")} strokeWidth="6" strokeLinecap="round" />
        <rect x="13" y="50" width="20" height="30" rx="9" fill={g("violet")} stroke={g("silver")} strokeWidth="2" />
        <rect x="63" y="50" width="20" height="30" rx="9" fill={g("violet")} stroke={g("silver")} strokeWidth="2" />
        <rect x="17" y="58" width="12" height="14" rx="5" fill={g("gold")} />
        <rect x="67" y="58" width="12" height="14" rx="5" fill={g("gold")} />
      </>
    );
  } else {
    body = (
      <>
        <ellipse cx="48" cy="88" rx="28" ry="4" fill="#000" opacity="0.45" />
        <path d="M26 34 H70 L74 80 Q74 84 70 84 H22 Q18 84 18 80 Z" fill={g("gold")} />
        <path d="M36 34 V26 Q36 14 48 14 Q60 14 60 26 V34" fill="none" stroke={g("gold")} strokeWidth="5" strokeLinecap="round" />
        <rect x="30" y="46" width="6" height="22" rx="3" fill="#ffffff" opacity="0.3" />
      </>
    );
  }

  return (
    <svg className="cat-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      {defs}
      {body}
    </svg>
  );
};

export default CategoryArt;
