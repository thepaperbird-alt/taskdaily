import type { Metadata } from "next";
import { Geist, Courier_Prime } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const courierPrime = Courier_Prime({
  variable: "--font-typewriter",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "TaskDaily",
  description: "Minimal task management and daily journaling",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${courierPrime.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  var meta = document.querySelector('meta[name="color-scheme"]');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var resolvedDark = theme === 'dark' || (!theme && prefersDark);
                  if (meta) {
                    meta.setAttribute('content', theme === 'dark' || theme === 'light' ? theme : 'light dark');
                  }
                  if (resolvedDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${geistSans.className} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
