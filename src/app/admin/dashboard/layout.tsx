import type { ReactNode } from "react";

export default function AdminDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `[data-rcb-hero-title], [data-rcb-hero-title] * { color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; }` }} />
      {children}
    </>
  );
}
