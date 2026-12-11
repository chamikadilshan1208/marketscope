import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function SectionPlaceholder({ title }: { title: string }) {
  return (
    <>
      <header className="page-header"><h1>{title}</h1></header>
      <section className="panel placeholder">
        <h2>This section is pending implementation.</h2>
        <Link href="/" className="button"><ArrowLeft size={16} aria-hidden="true" /> Market Overview</Link>
      </section>
    </>
  );
}
