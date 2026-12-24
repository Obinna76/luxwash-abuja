import { Suspense } from "react";
import type { Metadata } from "next";
import { PromotionDetail } from "@/components/Promotions";

export const metadata: Metadata = { title: "Offer | Lux-Wash Abuja" };

export default function PromotionPage({ params }: PageProps<"/promotions/[id]">) {
  return <Suspense fallback={null}>{params.then(({ id }) => <PromotionDetail id={id} />)}</Suspense>;
}
