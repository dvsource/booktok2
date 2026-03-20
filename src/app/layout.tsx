import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookTok - Vocabulary Builder",
  description: "Learn vocabulary from your favorite books",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
