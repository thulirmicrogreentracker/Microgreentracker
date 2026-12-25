import { useId } from 'react';

/** Illustration of a clear clamshell box of microgreens with its weight on the label; the bigger box is drawn bigger. */
export default function BoxArt({ grams, large = false }: { grams: number; large?: boolean }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 120 84" className="box-art" aria-hidden="true">
      <g transform={large ? undefined : 'translate(60 80) scale(0.78) translate(-60 -80)'}>
        <defs>
          <clipPath id={clip}>
            <path d="M14 34 Q14 16 30 14 H90 Q106 16 106 34 L100 72 Q99 76 94 76 H26 Q21 76 20 72 Z" />
          </clipPath>
        </defs>
        <ellipse cx="60" cy="79" rx="46" ry="3" fill="#18372d" opacity="0.12" />
        <g clipPath={`url(#${clip})`}>
          <rect width="120" height="84" fill="#eef4ea" />
          {/* The leafy part of the tray picture, without the tray. */}
          <image href="/images/microgreen-tray.webp" x="-52" y="1" width="224" height="112" />
          <rect y="66" width="120" height="18" fill="#dfe9da" />
        </g>
        {/* The clear plastic: outline, the rim where the lid closes, and light on the lid. */}
        <path
          d="M14 34 Q14 16 30 14 H90 Q106 16 106 34 L100 72 Q99 76 94 76 H26 Q21 76 20 72 Z"
          fill="#ffffff"
          fillOpacity="0.14"
          stroke="#9db3a4"
          strokeWidth="1.6"
        />
        <rect x="9" y="33" width="102" height="5" rx="2.5" fill="#f4f8f2" stroke="#9db3a4" strokeWidth="1.2" />
        <path d="M24 28 Q25 20 34 19 H52" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity="0.85" />
        <rect x="36" y="46" width="48" height="21" rx="5" fill="#fff" stroke="#d6e0d2" />
        <text x="60" y="61.5" textAnchor="middle" fontSize="14" fontWeight="700" fill="#18372d">
          {grams} g
        </text>
      </g>
    </svg>
  );
}
