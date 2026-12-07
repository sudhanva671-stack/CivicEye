export default function CivicEyeLogo({ size = 48 }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#071e2b] via-[#0a2a38] to-[#061523] shadow-[0_0_24px_rgba(16,185,129,0.28)]"
    >
      <svg
        width={size * 0.72}
        height={size * 0.72}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="CivicEye Smart City Logo"
      >
        <defs>
          <linearGradient id="ceGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="55%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>

        {/* Outer Orbital Hex Ring */}
        <path
          d="M24 4L41 13.8V34.2L24 44L7 34.2V13.8L24 4Z"
          stroke="url(#ceGrad)"
          strokeWidth="2.4"
          strokeLinejoin="round"
          fill="rgba(16,185,129,0.08)"
        />

        {/* Mini Smart City Skyline Bars */}
        <path
          d="M15 31V23H19V31M21.5 31V17H26.5V31M29 31V21H33V31"
          stroke="#67E8F9"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Eco-Vision Eye Arc + Glowing Core */}
        <path
          d="M11 20C14.5 14.8 19 12.5 24 12.5C29 12.5 33.5 14.8 37 20"
          stroke="url(#ceGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="24" cy="14" r="2.2" fill="#34D399" />
      </svg>
    </div>
  )
}
