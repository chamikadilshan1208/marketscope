import type { Metadata } from "next";
import { Sidebar } from "@/components/sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MarketScope | Financial Analytics", template: "%s | MarketScope" },
  description: "Explore stored stock prices and trading volume.",
  icons: { icon: "/marketscope.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body className="dashboard-shell">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <Sidebar />
        <main id="main-content" className="workspace">{children}</main>
      </body>
    </html>
  );
}
