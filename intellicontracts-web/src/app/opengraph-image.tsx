import { ImageResponse } from "next/og";
import { OgCard } from "@/features/seo/components/OgCard";

export const alt =
  "IntelliContracts — Zero-Knowledge Smart Contract Infrastructure";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<OgCard />, {
    ...size,
  });
}
