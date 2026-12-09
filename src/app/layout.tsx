import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import TabBar from "@/components/TabBar";
import OnboardingGate from "@/components/OnboardingGate";
import ServiceWorker from "@/components/ServiceWorker";
import SyncAgent from "@/components/SyncAgent";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Petal",
  description: "Small, kind steps towards better health.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#faf6ef",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrument.variable} antialiased`}>
      <body>
        <div className="paper relative mx-auto min-h-dvh w-full max-w-[440px] sm:shadow-[0_0_0_1px_var(--color-line),0_30px_80px_-30px_rgba(60,40,20,0.25)]">
          <main className="px-5 pb-32 pt-[max(env(safe-area-inset-top),20px)]">{children}</main>
          <TabBar />
          <OnboardingGate />
          <ServiceWorker />
          <SyncAgent />
        </div>
      </body>
    </html>
  );
}
