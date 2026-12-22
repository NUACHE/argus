import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Geist_Mono, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { uiStyleInitScript } from "@/lib/ui-style-script";
import "./globals.css";

const chakraPetch = Chakra_Petch({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

// Neo-brutalism style's heading/body face (only used when that style is on).
const spaceGrotesk = Space_Grotesk({
  variable: "--font-brutal",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ARGUS — Finance Dashboard",
  description: "Manage your finances with ARGUS",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ARGUS",
  },
};

export const viewport: Viewport = {
  themeColor: "#7469e8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${chakraPetch.variable} ${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved visual style before first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: uiStyleInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
