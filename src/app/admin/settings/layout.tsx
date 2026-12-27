import type { ReactNode } from "react";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-settings="1">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            [data-rcb-settings] h1,
            [data-rcb-settings] h2 {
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
