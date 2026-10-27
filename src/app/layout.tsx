import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { ToastProvider } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SetupScreen } from "@/components/setup-screen";
import { isDbConfigured } from "@/lib/db";
import "./globals.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/pages.css";
import "./styles/detail.css";
import "./styles/account.css";
import "./styles/admin.css";
import "./styles/overlays.css";
import "./styles/responsive.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "HATCH — Build. Share. Evolve.",
    template: "%s · HATCH",
  },
  description:
    "HATCH is a developer community for sharing work in progress, testing ideas in public, giving considered feedback, and publishing the iterations that follow. Your work deserves to be experienced.",
  applicationName: "HATCH",
  keywords: [
    "developer community",
    "side projects",
    "build in public",
    "feedback",
    "iteration",
    "open source",
  ],
  authors: [{ name: "HATCH" }],
  openGraph: {
    type: "website",
    siteName: "HATCH",
    title: "HATCH — Build. Share. Evolve.",
    description:
      "Share work in progress, test ideas in public, and publish the iterations that follow.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "HATCH — Build. Share. Evolve.",
    description:
      "A developer community for work in progress and the iterations that follow.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
    { media: "(prefers-color-scheme: dark)", color: "#101010" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem("hatch-theme");
    var dark = stored === "dark" || (!stored && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  } catch (error) {
    document.documentElement.dataset.theme = "light";
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const dbReady = isDbConfigured();

  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {dbReady ? (
          <ToastProvider>
            <SiteHeader />
            <main id="main">{children}</main>
            <SiteFooter />
          </ToastProvider>
        ) : (
          <SetupScreen />
        )}
      </body>
    </html>
  );
}
