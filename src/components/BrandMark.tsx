interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * EriTrail Shield-and-Receipt brand mark in deep forest green and subtle gold.
 */
export function ShieldReceiptMark({ size = 32, className = "" }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Shield body in deep forest green */}
      <path
        d="M20 3L6 8.6V19.2C6 28.1 11.95 35.85 20 38C28.05 35.85 34 28.1 34 19.2V8.6L20 3Z"
        fill="#0E3B2C"
      />
      {/* Subtle gold inner shield border */}
      <path
        d="M20 5.1L8.2 9.8V19.1C8.2 26.8 13.3 33.4 20 35.4C26.7 33.4 31.8 26.8 31.8 19.1V9.8L20 5.1Z"
        stroke="#C99A3E"
        strokeWidth="1.2"
        strokeOpacity="0.85"
      />
      {/* Receipt silhouette inside shield */}
      <path
        d="M14.5 11.5H25.5V27.2L23.6 25.8L21.8 27.2L20 25.8L18.2 27.2L16.4 25.8L14.5 27.2V11.5Z"
        fill="#FAF9F5"
      />
      {/* Gold verification checkmark + receipt lines */}
      <path
        d="M17.2 16.3L19.1 18.2L23.1 14.2"
        stroke="#B8862D"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 21.3H23"
        stroke="#0E3B2C"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M17 23.8H21"
        stroke="#0E3B2C"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
}

export function EriTrailWordmark({
  onClick,
  light = false,
}: {
  onClick?: () => void;
  light?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E3B2C] cursor-pointer"
    >
      <ShieldReceiptMark size={28} />
      <span
        className={`font-display text-lg font-bold tracking-tight ${
          light ? "text-white" : "text-[#0E3B2C]"
        }`}
      >
        EriTrail
      </span>
    </button>
  );
}
