import React from "react";

export function BrandLogo({
  size = 32,
  variant = "light",
}: {
  size?: number;
  variant?: "light" | "dark";
}) {
  const petalFill = variant === "light" ? "#CBE0D1" : "#265134";
  const centerFill = variant === "light" ? "#FFFFFF" : "#346A46";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Medi-Bridge logo"
    >
      <path
        d="M20 7C16.5 12.5 15.2 18.2 20 28C24.8 18.2 23.5 12.5 20 7Z"
        fill={centerFill}
      />
      <path
        d="M18.2 27.6C12.2 25.5 8.4 20.5 7.5 13.5C13.2 14.5 16.8 18.8 18.2 27.6Z"
        fill={petalFill}
        fillOpacity="0.92"
      />
      <path
        d="M21.8 27.6C27.8 25.5 31.6 20.5 32.5 13.5C26.8 14.5 23.2 18.8 21.8 27.6Z"
        fill={petalFill}
        fillOpacity="0.92"
      />
      <path
        d="M12 31.5C15.5 29.8 24.5 29.8 28 31.5"
        stroke={centerFill}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
