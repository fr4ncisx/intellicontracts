import React from "react";
import Image from "next/image";
import darkThemeLogo from "../../../public/brand/intelli-logo-symbol.webp";
import lightThemeLogo from "../../../public/brand/intelli-logo-symbol-light.webp";

interface BrandLogoProps {
  readonly className?: string;
  readonly size?: number;
}

export function BrandLogo({
  className = "w-8 h-8",
  size = 32,
}: BrandLogoProps) {
  return (
    <div
      className={`relative flex items-center justify-center shrink-0 ${className}`}
    >
      <Image
        src={darkThemeLogo}
        alt="IntelliContracts"
        width={size}
        height={size}
        className="brand-logo-dark w-full h-full object-contain"
        priority
      />
      <Image
        src={lightThemeLogo}
        alt="IntelliContracts"
        width={size}
        height={size}
        className="brand-logo-light w-full h-full object-contain"
        priority
      />
    </div>
  );
}
