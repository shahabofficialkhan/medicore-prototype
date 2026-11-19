import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediCore | Fictional appointment demo",
  description: "A fictional scheduling prototype for the MediCore demo."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
