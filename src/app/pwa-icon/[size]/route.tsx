import { ImageResponse } from "next/og";
import { AppIconDesign } from "../../app-icon-design";

const SIZES = [192, 512] as const;

export const dynamicParams = false;
export function generateStaticParams() {
  return SIZES.map((size) => ({ size: String(size) }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  return new ImageResponse(<AppIconDesign />, { width: size, height: size });
}
