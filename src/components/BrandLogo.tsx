import { LogoIcon } from "@/components/LogoIcon";

const COLOR_MAP: Record<string, "emerald" | "gold" | "navy" | "white"> = {
  "#10b981": "emerald",
  "#d97706": "gold",
  "#0f2338": "navy",
  "#ffffff": "white",
};

type BrandLogoProps = {
  size?: number;
  color?: string;
  className?: string;
};

export function BrandLogo({ size = 24, color = "#d97706", className = "" }: BrandLogoProps) {
  const variant = COLOR_MAP[color.toLowerCase()] ?? "gold";
  return <LogoIcon size={size} variant={variant} className={className} />;
}
