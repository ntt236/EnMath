import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Noto_Sans } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext", "greek", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const notoSansIpa = Noto_Sans({
  subsets: ["latin", "latin-ext", "greek", "vietnamese"],
  weight: ["400", "500"],
  variable: "--font-ipa",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Toán 9 Song Ngữ — Chinh phục Toán 9 – Mở rộng tư duy bằng tiếng Anh",
  description:
    "Website học liệu số “Toán 9 song ngữ” — Chinh phục Toán 9 – Mở rộng tư duy bằng tiếng Anh (Trường THCS Nguyễn Phú Hường).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${jetbrainsMono.variable} ${notoSansIpa.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink-primary antialiased">
        {children}
      </body>
    </html>
  );
}
