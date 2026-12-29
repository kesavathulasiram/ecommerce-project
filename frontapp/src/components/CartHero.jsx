import "./CartHero.css";

/* One coherent 3D-style scene drawn in SVG. Every moving part has its own CSS animation
   (see CartHero.css), so the bags, tags, gift and rings float independently. */

const Tag = ({ x, y, scale = 1, rotate = 0, className = "" }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <g className={`ch-tag ${className}`}>
      <g transform={`rotate(${rotate})`}>
        <rect x="-24" y="-24" width="48" height="48" rx="12" fill="url(#ch-gold)" stroke="#fff6cf" strokeOpacity="0.7" />
        <rect x="-24" y="-24" width="48" height="48" rx="12" fill="none" stroke="#c98700" strokeOpacity="0.35" strokeWidth="1" />
        <circle cx="-12" cy="-12" r="4.2" fill="#06122d" />
        <text
          x="3"
          y="9"
          textAnchor="middle"
          fontFamily="Inter, Arial, sans-serif"
          fontWeight="900"
          fontSize="25"
          fill="#06122d"
        >
          %
        </text>
      </g>
    </g>
  </g>
);

const Bag = ({ x, y, w, h, handle, fill, className }) => (
  <g className={`ch-bag ${className}`}>
    <path
      d={handle}
      fill="none"
      stroke={fill === "gold" ? "url(#ch-handle-gold)" : "#7dbbff"}
      strokeWidth="5.5"
      strokeLinecap="round"
    />
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="13"
      fill={fill === "gold" ? "url(#ch-gold-bag)" : "url(#ch-blue-bag)"}
      stroke={fill === "gold" ? "#fff3c2" : "#bfe0ff"}
      strokeOpacity="0.45"
    />
    <rect x={x + 9} y={y + 14} width={Math.max(8, w * 0.1)} height={h - 34} rx="5" fill="#ffffff" opacity="0.28" />
    <rect x={x + w * 0.2} y={y + h * 0.42} width={w * 0.6} height={3.5} rx="2" fill="#ffffff" opacity="0.14" />
  </g>
);

const CartHero = () => (
  <div className="cart-hero">
    <svg
      className="ch-svg"
      viewBox="0 0 520 440"
      role="img"
      aria-label="Animated shopping cart with blue and gold shopping bags, floating discount tags, a gift box and golden light rings"
    >
      <defs>
        <radialGradient id="ch-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#3b82f6" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#1d4ed8" stopOpacity="0.18" />
          <stop offset="1" stopColor="#0a1a40" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ch-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset="0.35" stopColor="#ffd44d" />
          <stop offset="0.7" stopColor="#f5ad00" />
          <stop offset="1" stopColor="#c98700" />
        </linearGradient>
        <linearGradient id="ch-gold-bag" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff1b0" />
          <stop offset="0.45" stopColor="#ffc83a" />
          <stop offset="1" stopColor="#b57400" />
        </linearGradient>
        <linearGradient id="ch-blue-bag" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#8cc8ff" />
          <stop offset="0.4" stopColor="#2f6fe6" />
          <stop offset="1" stopColor="#14307e" />
        </linearGradient>
        <linearGradient id="ch-handle-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe9a0" />
          <stop offset="1" stopColor="#b97a00" />
        </linearGradient>
        <linearGradient id="ch-basket" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f86e0" stopOpacity="0.85" />
          <stop offset="0.6" stopColor="#1d4190" stopOpacity="0.9" />
          <stop offset="1" stopColor="#0b1f52" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="ch-steel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cfe0ff" />
          <stop offset="0.5" stopColor="#7d9ed8" />
          <stop offset="1" stopColor="#dbe8ff" />
        </linearGradient>
        <linearGradient id="ch-ring" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c98700" />
          <stop offset="0.5" stopColor="#fff3c2" />
          <stop offset="1" stopColor="#ffb700" />
        </linearGradient>
        <linearGradient id="ch-ring-blue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="0.5" stopColor="#9bd4ff" />
          <stop offset="1" stopColor="#38a1ff" />
        </linearGradient>
        <filter id="ch-soft" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <filter id="ch-bloom" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient halo */}
      <ellipse className="ch-halo" cx="260" cy="230" rx="240" ry="200" fill="url(#ch-halo)" />

      {/* Golden light rings: a soft base ellipse plus a sweeping highlight */}
      <g transform="rotate(-9 260 300)">
        <ellipse cx="260" cy="300" rx="232" ry="68" fill="none" stroke="rgba(255, 205, 70, 0.22)" strokeWidth="1.5" />
        <ellipse
          cx="260"
          cy="300"
          rx="232"
          ry="68"
          fill="none"
          stroke="url(#ch-ring)"
          strokeWidth="3.6"
          strokeLinecap="round"
          pathLength="100"
          className="ch-sweep"
          filter="url(#ch-bloom)"
        />
      </g>
      <g transform="rotate(8 260 300)">
        <ellipse cx="260" cy="300" rx="206" ry="58" fill="none" stroke="rgba(56, 161, 255, 0.24)" strokeWidth="1.5" />
        <ellipse
          cx="260"
          cy="300"
          rx="206"
          ry="58"
          fill="none"
          stroke="url(#ch-ring-blue)"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength="100"
          className="ch-sweep ch-sweep-reverse"
        />
      </g>

      {/* Floor shadow */}
      <ellipse cx="262" cy="404" rx="176" ry="20" fill="#000" opacity="0.55" filter="url(#ch-soft)" />

      <g className="ch-cart">
        {/* Chassis */}
        <path d="M176 324 H404" stroke="url(#ch-steel)" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M204 324 L210 366" stroke="url(#ch-steel)" strokeWidth="6" strokeLinecap="round" />
        <path d="M378 324 L372 366" stroke="url(#ch-steel)" strokeWidth="6" strokeLinecap="round" />
        <path d="M148 140 L170 322" stroke="url(#ch-steel)" strokeWidth="5" strokeLinecap="round" opacity="0.75" />

        {/* Handle with gold knob */}
        <path d="M428 138 L480 96" stroke="url(#ch-gold)" strokeWidth="9" strokeLinecap="round" />
        <circle cx="486" cy="91" r="11" fill="url(#ch-gold)" stroke="#fff6cf" strokeOpacity="0.6" />
        <circle cx="486" cy="91" r="16" fill="none" stroke="#ffd44d" strokeOpacity="0.35" strokeWidth="2" filter="url(#ch-bloom)" />

        {/* Basket body and wire grid */}
        <path
          d="M150 140 H430 L404 298 Q402 306 394 306 H186 Q178 306 176 298 Z"
          fill="url(#ch-basket)"
          stroke="#cfe0ff"
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />
        <g stroke="rgba(214, 232, 255, 0.5)" strokeWidth="1.8" fill="none">
          <path d="M206 140 L222 306" />
          <path d="M262 140 L267 306" />
          <path d="M318 140 L313 306" />
          <path d="M374 140 L358 306" />
          <path d="M156 180 H424" />
          <path d="M162 220 H418" />
          <path d="M169 260 H411" />
        </g>

        {/* Gold rim */}
        <rect x="146" y="133" width="288" height="11" rx="5.5" fill="url(#ch-gold)" />
        <rect x="152" y="135" width="276" height="2" rx="1" fill="#fffbe6" opacity="0.8" />

        {/* Wheels */}
        {[[210, 380], [378, 380], [178, 404]].map(([cx, cy]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r="17" fill="#060e24" stroke="#b9cdf0" strokeWidth="3" />
            <circle cx={cx} cy={cy} r="8" fill="#cfe0ff" />
            <circle cx={cx} cy={cy} r="3" fill="url(#ch-gold)" />
          </g>
        ))}
      </g>

      {/* Shopping bags: each one floats on its own timer */}
      <Bag x={188} y={118} w={96} h={122} handle="M212 118 Q212 84 236 84 Q260 84 260 118" fill="blue" className="ch-bag-a" />
      <Bag x={290} y={100} w={100} h={140} handle="M320 100 Q320 66 340 66 Q360 66 360 100" fill="gold" className="ch-bag-b" />
      <Bag x={246} y={180} w={74} h={98} handle="M264 180 Q264 154 283 154 Q302 154 302 180" fill="blue" className="ch-bag-c" />

      {/* Discount tags: outer group positions, inner group floats */}
      <Tag x={78} y={156} rotate={-14} className="ch-tag-a" />
      <Tag x={442} y={210} scale={0.92} rotate={12} className="ch-tag-b" />
      <Tag x={392} y={44} scale={0.7} rotate={-8} className="ch-tag-c" />

      {/* Gift box */}
      <g transform="translate(444 326)">
        <g className="ch-gift">
          <rect x="-36" y="-6" width="72" height="56" rx="7" fill="url(#ch-gold)" stroke="#fff6cf" strokeOpacity="0.5" />
          <rect x="-40" y="-20" width="80" height="18" rx="6" fill="url(#ch-gold)" stroke="#fff6cf" strokeOpacity="0.6" />
          <rect x="-5" y="-20" width="10" height="74" fill="#fff3c2" opacity="0.9" />
          <ellipse cx="-11" cy="-30" rx="11" ry="7" fill="#fff3c2" stroke="#c98700" strokeWidth="1.5" transform="rotate(-18 -11 -30)" />
          <ellipse cx="11" cy="-30" rx="11" ry="7" fill="#fff3c2" stroke="#c98700" strokeWidth="1.5" transform="rotate(18 11 -30)" />
        </g>
      </g>

      {/* Sparkles */}
      {[
        [58, 52, 0],
        [474, 46, 1.2],
        [236, 22, 0.6],
        [34, 300, 1.8],
        [500, 292, 2.4]
      ].map(([x, y, delay]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path
            className="ch-spark"
            style={{ animationDelay: `${delay}s` }}
            d="M0 -11 Q1.2 -1.2 11 0 Q1.2 1.2 0 11 Q-1.2 1.2 -11 0 Q-1.2 -1.2 0 -11 Z"
            fill="#fff3c2"
            filter="url(#ch-bloom)"
          />
        </g>
      ))}

      {/* Tiny floating light dots for depth */}
      {[
        [120, 60, 0.4],
        [300, 330, 1.1],
        [520, 120, 1.7],
        [24, 200, 2.2]
      ].map(([x, y, delay]) => (
        <circle
          key={`dot-${x}-${y}`}
          className="ch-dot"
          style={{ animationDelay: `${delay}s` }}
          cx={x}
          cy={y}
          r="2.2"
          fill="#ffd95a"
        />
      ))}
    </svg>
  </div>
);

export default CartHero;
