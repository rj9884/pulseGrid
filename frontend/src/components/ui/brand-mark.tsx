import * as React from "react";

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "h-7 w-7" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="6"
        fill="#0b0d11"
        stroke="#262c38"
        strokeWidth="1.25"
      />
      <path
        d="M5 14H8.75L11.25 7.5L14.5 20.5L17.5 11.5L19.5 14H23"
        stroke="#00e599"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23" cy="14" r="1.5" fill="#2ef2aa" />
    </svg>
  );
}
