import type { PropsWithChildren } from "react";

export default function FullWidthLayout({ children }: PropsWithChildren) {
  return (
    <main className="min-h-screen w-full">
      {children}
    </main>
  );
}