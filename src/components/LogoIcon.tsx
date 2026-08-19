import { type SVGProps } from "react";

interface LogoProps extends SVGProps<SVGSVGElement> {
  variant?: "emerald" | "gold" | "navy" | "white";
  size?: number;
}

export function LogoIcon({
  variant = "gold",
  size = 24,
  className = "",
  ...props
}: LogoProps) {
  const colors = {
    emerald: "#10b981",
    gold: "#d97706",
    navy: "#0f2338",
    white: "#ffffff",
  };

  const strokeColor = colors[variant];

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
      {/* Cabeça e Bico Curvado */}
      <path
        d="M66 22C62 22 59 24.5 58 27.5C56 31.5 57 36.5 54 40.5C51 44.5 46 46.5 41 48.5C35 50.5 29 54.5 27 60.5C26 63.5 27 67.5 30 69.5C34 71.5 40 69.5 44 65.5C48 61.5 51 55.5 53 49.5C55 43.5 57 38.5 61 35.5C64 32.5 68 31.5 72 30.5C76 29.5 81 27.5 83 23.5C79 24.5 74 24.5 70 23.5C68 23 67 22 66 22Z"
        stroke={strokeColor}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Corpo e Penugem das Asas */}
      <path
        d="M33 58.5C37 54.5 43 52.5 49 53.5C53 54.5 56 58.5 54 62.5C52 66.5 46 70.5 40 71.5C36 72.5 32 69.5 31 65.5C30 62.5 31 60.5 33 58.5Z"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Pernas e Patas */}
      <path
        d="M43 66.5L45 86.5M45 86.5L41 88.5M45 86.5L49 88.5M49 64.5L52 86.5L52 86.5L48 88.5M52 86.5L56 88.5"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Olho */}
      <circle cx="62" cy="26" r="1.5" fill={strokeColor} />
    </svg>
  );
}
