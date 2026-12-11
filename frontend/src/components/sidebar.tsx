"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ChartNoAxesCombined, Database, FlaskConical, LayoutDashboard } from "lucide-react";

const routes = [
  { href: "/", label: "Market Overview", icon: LayoutDashboard },
  { href: "/forecasting-lab", label: "Forecasting Lab", icon: FlaskConical },
  { href: "/model-performance", label: "Model Performance", icon: ChartNoAxesCombined },
  { href: "/data-explorer", label: "Data Explorer", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="dashboard-sidebar">
      <Link href="/" className="brand">
        <span className="brand-mark"><Activity size={22} aria-hidden="true" /></span>
        <span>Market<span className="brand-accent">Scope</span><small>Financial analytics</small></span>
      </Link>
      <nav aria-label="Dashboard" className="sidebar-nav">
        {routes.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="sidebar-source"><Database size={15} aria-hidden="true" /> SQLite market history</div>
    </aside>
  );
}
