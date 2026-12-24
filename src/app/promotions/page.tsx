import type { Metadata } from "next";
import { PromotionList } from "@/components/Promotions";

export const metadata: Metadata = { title: "Promotions | Lux-Wash Abuja" };

/** Public, so shared links work. The server only ever returns live offers. */
export default function PromotionsPage() {
  return <PromotionList />;
}
