import type { Metadata } from "next";
import { IBM_Plex_Sans, Playfair_Display, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ThemeColorManager } from "@/components/pwa/ThemeColorManager";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { AmbientBackground } from "@/components/layout/AmbientBackground";
import { Toaster } from "sonner";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FinChat — Conversational Financial Ledger",
  description:
    "Log expenses line by line with natural language AI. Ruled accounts, smart category deduplication, friend debt tracking, and real-time ledger analytics.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FinChat",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} ${playfairDisplay.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              function isExtensionError(msg, file) {
                var m = (msg || '').toString();
                var f = (file || '').toString();
                return f.includes('extension') ||
                  f.includes('keyboard-shortcuts') ||
                  f.includes('chrome-extension') ||
                  f.includes('moz-extension') ||
                  m.includes('Injection error') ||
                  m.includes('Crypto site') ||
                  m.includes('SecurityError') ||
                  m.includes('cross-origin frame') ||
                  m.includes("reading 'location'");
              }
              window.addEventListener('error', function(e) {
                if (isExtensionError(e.message, e.filename)) {
                  e.stopImmediatePropagation();
                  e.preventDefault();
                }
              }, true);
              window.addEventListener('unhandledrejection', function(e) {
                var reason = e.reason ? (e.reason.message || e.reason.toString()) : '';
                if (isExtensionError(reason, '')) {
                  e.stopImmediatePropagation();
                  e.preventDefault();
                }
              }, true);
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased selection:bg-accent/20 selection:text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <AmbientBackground />
          <ThemeColorManager />
          <QueryProvider>
            <AuthProvider>
              {children}
              <InstallPrompt />
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: "var(--surface)",
                    color: "var(--foreground)",
                    border: "1px solid var(--border)",
                    fontFamily: "var(--font-sans)",
                    borderRadius: "12px",
                  },
                }}
              />
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
