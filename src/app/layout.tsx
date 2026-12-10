import type { Metadata, Viewport } from "next";
import { SessionProvider } from "@/features/session/session-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "찍퀴 — 사진 한 장이면 퀴즈가 돼요",
  description:
    "교과서나 필기 사진을 올리면 AI가 객관식, OX, 빈칸 문제를 만들고, 틀린 문제는 해설과 함께 다시 풀어 볼 수 있어요.",
  applicationName: "찍퀴",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="preload"
          href="/fonts/pretendard/PretendardVariable.subset.90.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/pretendard/PretendardVariable.subset.91.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-page focus:px-3 focus:py-2"
        >
          본문으로 건너뛰기
        </a>
        <SessionProvider>
          <main id="main" className="h-full min-h-0">
            {children}
          </main>
        </SessionProvider>
      </body>
    </html>
  );
}
