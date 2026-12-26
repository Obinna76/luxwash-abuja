export default function VerifiedBadge({
  size = 18,
  color = "#1877F2",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Verified account"
      role="img"
    >
      <path
        d="M12 0.8L14.7 2.2L17.7 1.9L19.1 4.6L21.8 6L21.5 9L23 12L21.5 14.8L21.8 17.8L19.1 19.2L17.7 21.9L14.7 21.6L12 23L9.2 21.6L6.2 21.9L4.8 19.2L2.1 17.8L2.4 14.8L1 12L2.4 9L2.1 6L4.8 4.6L6.2 1.9L9.2 2.2L12 0.8Z"
        fill={color}
      />
      <path
        d="M7.5 12.2L10.3 15L16.5 8.8"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
