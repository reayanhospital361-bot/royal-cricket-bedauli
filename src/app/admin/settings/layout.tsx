import type { ReactNode } from "react";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-settings="1">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            html body [data-rcb-settings="1"] h1,
            html body [data-rcb-settings="1"] h2,
            html body [data-rcb-settings="1"] h3,
            html body [data-rcb-settings="1"] h4 {
              color: #ffffff !important;
              -webkit-text-fill-color: #ffffff !important;
            }
            html body [data-rcb-settings="1"] input,
            html body [data-rcb-settings="1"] textarea,
            html body [data-rcb-settings="1"] select {
              color: #0f172a !important;
              -webkit-text-fill-color: #0f172a !important;
            }
          `,
        }}
      />
      {children}
    </div>
  );
}
