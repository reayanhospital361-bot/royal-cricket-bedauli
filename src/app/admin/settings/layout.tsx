import type { ReactNode } from "react";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-settings="1">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            [data-rcb-settings] h1,
            [data-rcb-settings] h2,
            [data-rcb-settings] h3,
            [data-rcb-settings] h4,
            [data-rcb-settings] p.font-bold,
            [data-rcb-settings] p.font-extrabold,
            [data-rcb-settings] p.font-black,
            [data-rcb-settings] div.font-bold,
            [data-rcb-settings] div.font-extrabold,
            [data-rcb-settings] div.font-black {
              color: #ffffff !important;
              -webkit-text-fill-color: #ffffff !important;
            }
          `,
        }}
      />
      {children}
    </div>
  );
}
