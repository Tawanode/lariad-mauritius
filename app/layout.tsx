import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { getSiteUrl } from "@/lib/env";

const fontDisplay = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-display",
});

const fontButton = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-button",
});

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "L'Escale Vanille | Accommodation Near Tahiti Airport",
    template: "%s | L'Escale Vanille - 500m de l'aéroport",
  },
  description:
    "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.",
  keywords: [
    "L'Escale Vanille",
    "accommodation near Tahiti Airport",
    "self-catering apartments in Tahiti",
    "accommodation in Fa'a'ā",
    "holiday apartments in French Polynesia",
    "accommodation near Papeete",
  ],
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "L'Escale Vanille | Accommodation Near Tahiti Airport",
    description:
      "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.",
    siteName: "L'Escale Vanille - 500m de l'aéroport",
    images: [
      {
        url: "/images/lescale-vanille-exterior.webp",
        width: 1200,
        height: 630,
        alt: "L'Escale Vanille - Self-Catering Apartments in Fa'a'ā, Tahiti",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "L'Escale Vanille | Accommodation Near Tahiti Airport",
    description:
      "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Self-catering apartments with private bathrooms, air conditioning, free Wi-Fi and parking 500 m from Tahiti-Faa'a Airport.",
    images: ["/images/lescale-vanille-exterior.webp"],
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
      className={`${fontDisplay.variable} ${fontButton.variable}`}
      suppressHydrationWarning
    >
      <body
        suppressHydrationWarning
        className="antialiased bg-off-white text-deep-charcoal selection:bg-palm-green/20 selection:text-palm-green min-h-screen flex flex-col font-sans"
      >
        {children}
      </body>
    </html>
  );
}
