import React from "react";

export function BrandLogo({
  size = 34,
  variant = "light",
}: {
  size?: number;
  variant?: "light" | "dark";
}) {
  const isLight = variant === "light";
  const bg = isLight ? "#FFFFFF" : "#265134";
  const fg = isLight ? "#265134" : "#FFFFFF";
  const ring = isLight ? "#CBE0D1" : "#CBE0D1";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Medi-Bridge MB logo"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="10"
        fill={bg}
        stroke={ring}
        strokeWidth="1.5"
      />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fill={fg}
        fontFamily="Georgia, 'Times New Roman', Times, serif"
        fontWeight="700"
        fontSize="17"
        letterSpacing="-0.8"
      >
        MB
      </text>
    </svg>
  );
}
