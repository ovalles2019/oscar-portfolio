import type { Metadata } from "next";
import "@fontsource-variable/inter";
import SiteChat from "@/components/site-chat";
import Navbar from "@/components/navbar";
import BackToTop from "@/components/back-to-top";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oscar Valles — Forward Deployment Engineer (FDE) | AI & Cloud",
  description:
    "Oscar Valles is an AI Engineer at Kyndryl focused on forward deployment. Explore his architecture decisions, AI evaluation tools, and cloud projects.",
};

const themeBoot = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'){document.documentElement.setAttribute('data-theme','light');document.documentElement.classList.remove('dark');}else{document.documentElement.setAttribute('data-theme','dark');document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] font-sans antialiased">
        <ThemeProvider>
          <Navbar />
          {children}
          <BackToTop />
          <SiteChat />
        </ThemeProvider>
      </body>
    </html>
  );
}
