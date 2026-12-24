import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SafeClick — Check before you …",
  description:
    "Review suspicious links for common warning signs before opening them. No accounts required."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
