import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SWCare | Local care demo",
  description: "A fictional, local-first care scheduling and provider operations prototype."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
