import type { Metadata, Viewport } from "next";
import { Amiri, Noto_Nastaliq_Urdu, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { getAppShellNavData, getCurriculumData } from "@/lib/curriculum";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-urdu",
  display: "swap",
});

const curriculum = getCurriculumData();

export const metadata: Metadata = {
  title: {
    default: curriculum.program.title,
    template: `%s | ${curriculum.program.title}`,
  },
  description: `3-year ${curriculum.program.tradition} Dars-e-Nizami LMS featuring paired Arabic Matn and Urdu Sharh PDF reading, Dars lectures, and study tracking.`,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF8F3" },
    { media: "(prefers-color-scheme: dark)", color: "#111715" },
  ],
};

// Runs synchronously before React hydration to prevent light/dark/sepia flash
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('dars-theme');if(t==='dark'||t==='sepia'||t==='light'){document.documentElement.setAttribute('data-theme',t);if(t==='dark'){document.documentElement.classList.add('dark');}}else{document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { books, years, overall, activeBookId } = getAppShellNavData(curriculum);

  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${amiri.variable} ${notoNastaliqUrdu.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased">
        <AppShell
          programTitle={curriculum.program.title}
          programTradition={curriculum.program.tradition}
          books={books}
          years={years}
          overall={overall}
          activeBookId={activeBookId}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
