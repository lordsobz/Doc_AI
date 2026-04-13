import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trợ lý Kiểm tra Tuân thủ AI",
  description: "Trợ lý hỏi đáp, phân loại tài liệu và kiểm tra tuân thủ quy định."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
