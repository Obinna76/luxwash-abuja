import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { PwaRegister } from "@/components/PwaRegister";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const title = "Lux-Wash Abuja | Fresh. Folded. Delivered.";
const description = "Monthly laundry subscriptions for busy homes across Abuja. We pick up, we wash, we deliver.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Lux-Wash Abuja",
    locale: "en_NG",
    type: "website",
    images: [{ url: "/og-image.jpg", width: 1200, height: 675, alt: "Lux-Wash Abuja laundry subscription plans" }],
  },
  applicationName: "Lux-Wash Abuja",
  appleWebApp: {
    capable: true,
    title: "Lux-Wash",
    // Transparent status bar: the page draws behind the time, Dynamic Island and icons.
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b3aa8",
  // Lets the page (and the top bars) draw behind the iPhone notch / Dynamic Island.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <PwaRegister />
      </body>
    </html>
  );
}
