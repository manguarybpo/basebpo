import { type SVGProps } from "react";

interface BrandLogoProps extends SVGProps<SVGSVGElement> {
  color?: string;
  size?: number;
}

export function BrandLogo({ color = "currentColor", size = 24, className = "", ...props }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M30 56C25 51 27 43 35 40C43 37 50 40 52 46C54 40 50 32 44 26C39 21 41 15 47 13C53 11 60 14 62 19C63 22 61 25 58 26C65 24 75 22 83 25"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M40 58L36 82M36 82L31 89M36 82L41 89" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M49 58L51 85M51 85L46 91M51 85L56 91" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="57" cy="18" r="1.7" fill={color} />
    </svg>
  );
}
