// The Jobs page's portal icons that lucide has no glyph for (desktop pages/JobsPage/icons.jsx), copied verbatim.
import React from "react";

export const Monster = React.forwardRef(
  ({ size = 24, strokeWidth = 2.2, ...props }, ref) => (
    <svg
      ref={ref}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M6 19V5L12 11L18 5V19"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
);

Monster.displayName = "Monster";
