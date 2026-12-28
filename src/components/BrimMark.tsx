export function BrimMark({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="BRIM mark"
    >
      {/* Inner molten pot fill */}
      <path
        d="M17 18 C24 20.5 34 20.5 41 18 C43 17.3 45 14 48 14 C52.2 14 54 17.2 54 22 V31 C54 33.2 52.2 35 50 35 C47.8 35 46 33.2 46 31 V23 C46 21 45 20 43.5 20.5 V34 C43.5 42.5 37.5 48.5 30 48.5 C22.5 48.5 16.5 42.5 16.5 34 V18.5 Z"
        fill="url(#brimMarkGrad)"
      />
      {/* Warm off-white U vessel */}
      <path
        d="M12 15 V34 C12 45 20 53 30 53 C40 53 48 45 48 34 V26"
        stroke="#F5F2EA"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Overflow droplet */}
      <circle cx="50" cy="43" r="2.6" fill="#FF6414" />
      <defs>
        <linearGradient id="brimMarkGrad" x1="16" y1="14" x2="54" y2="49" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF7A29" />
          <stop offset="1" stopColor="#F55A0A" />
        </linearGradient>
      </defs>
    </svg>
  );
}
