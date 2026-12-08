export const BrandMark = ({ className = "w-7 h-7" }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4"
        width="20"
        height="24"
        rx="3"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M8 4V28"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.45"
      />
      <path
        d="M23 8H28V24H23"
        stroke="var(--accent)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 11.5H18.5M12.5 16H17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};
