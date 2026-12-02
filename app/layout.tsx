import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { PagesProvider } from "@/lib/pages-context";
import WorkspaceShell from "@/components/WorkspaceShell";

export const metadata: Metadata = {
  title: "Sotion",
  description:
    "An open-source, self-hosted Notion-style workspace for notes and docs.",
};

const themeScript = `(function(){try{var stored=localStorage.getItem("sotion-theme");var prefers=window.matchMedia("(prefers-color-scheme: dark)").matches;if(stored==="dark"||(!stored&&prefers)){document.documentElement.classList.add("dark")}}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-white font-sans text-stone-900 dark:bg-zinc-950 dark:text-zinc-100">
        <PagesProvider>
          <WorkspaceShell>{children}</WorkspaceShell>
        </PagesProvider>
      </body>
    </html>
  );
}
