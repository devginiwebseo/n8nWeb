import "@/css/satoshi.css";
import "@/css/style.css";
import type { Metadata } from "next";
import NextTopLoader from "nextjs-toploader";
import type { PropsWithChildren } from "react";
import { Providers } from "../providers";

export const metadata: Metadata = {
  title: {
    template: "%s | NextAdmin - Authentication",
    default: "Sign In | NextAdmin",
  },
  description: "NextAdmin authentication pages",
};

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <NextTopLoader color="#5750F1" showSpinner={false} />
          <main className="min-h-screen bg-gray-2 dark:bg-[#020d1a]">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}