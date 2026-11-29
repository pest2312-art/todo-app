import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "할일 관리",
  description: "간편하고 빠른 윈도우용 할일 관리 프로그램",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
