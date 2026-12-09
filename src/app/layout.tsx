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
  title: "Math9 English — THCS Nguyễn Phú Hường",
  description:
    "Nền tảng học Toán lớp 9 bằng tiếng Anh (Song ngữ Anh – Việt) với Flashcard IPA, Bài tập 2 lượt chấm AI và 12 Trò chơi tương tác.",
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
