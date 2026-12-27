import type { ReactNode } from "react";

export default function AdminSettingsLayout({ children }: { children: ReactNode }) {
  return (
    <div data-rcb-settings="1" style={{ backgroundColor: "#f1f5f9", minHeight: "100vh" }}>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            /* Cricbuzz Style Clean Light Theme for Admin Settings */
            html body [data-rcb-settings="1"] {
              background-color: #f1f5f9 !important;
              color: #0f172a !important;
            }

            /* Cards & Containers -> Clean White */
            html body [data-rcb-settings="1"] section,
            html body [data-rcb-settings="1"] form > div,
            html body [data-rcb-settings="1"] [class*="bg-slate-9"],
            html body [data-rcb-settings="1"] [class*="bg-zinc-9"],
            html body [data-rcb-settings="1"] [class*="bg-gray-9"],
            html body [data-rcb-settings="1"] [class*="bg-[#0"] {
              background-color: #ffffff !important;
              background-image: none !important;
              border-color: #e2e8f0 !important;
              box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05) !important;
            }

            /* Top Header Banner -> Official Cricbuzz Green (#009270) */
            html body [data-rcb-settings="1"] header,
            html body [data-rcb-settings="1"] [class*="bg-gradient-to-r"] {
              background: linear-gradient(135deg, #009270 0%, #007a5e 100%) !important;
              border-color: #007a5e !important;
            }
            html body [data-rcb-settings="1"] header *,
            html body [data-rcb-settings="1"] [class*="bg-gradient-to-r"] h1,
            html body [data-rcb-settings="1"] [class*="bg-gradient-to-r"] h2,
            html body [data-rcb-settings="1"] [class*="bg-gradient-to-r"] p,
            html body [data-rcb-settings="1"] [class*="bg-gradient-to-r"] span {
              color: #ffffff !important;
              -webkit-text-fill-color: #ffffff !important;
            }

            /* Headings & Labels inside White Cards -> Crisp Dark Slate & Cricbuzz Green */
            html body [data-rcb-settings="1"] h1,
            html body [data-rcb-settings="1"] h2,
            html body [data-rcb-settings="1"] h3,
            html body [data-rcb-settings="1"] h4 {
              color: #0f172a !important;
              -webkit-text-fill-color: #0f172a !important;
            }
            html body [data-rcb-settings="1"] label,
            html body [data-rcb-settings="1"] p {
              color: #334155 !important;
              -webkit-text-fill-color: #334155 !important;
            }
            html body [data-rcb-settings="1"] [class*="text-emerald-"] {
              color: #009270 !important;
              -webkit-text-fill-color: #009270 !important;
            }

            /* Inputs & Textareas -> Crisp Light Fields */
            html body [data-rcb-settings="1"] input,
            html body [data-rcb-settings="1"] textarea,
            html body [data-rcb-settings="1"] select {
              background-color: #f8fafc !important;
              color: #0f172a !important;
              -webkit-text-fill-color: #0f172a !important;
              border: 1px solid #cbd5e1 !important;
            }
            html body [data-rcb-settings="1"] input:focus,
            html body [data-rcb-settings="1"] textarea:focus {
              border-color: #009270 !important;
              background-color: #ffffff !important;
              outline: none !important;
            }

            /* Submit / Save Button -> Cricbuzz Green */
            html body [data-rcb-settings="1"] button[type="submit"] {
              background-color: #009270 !important;
              color: #ffffff !important;
              -webkit-text-fill-color: #ffffff !important;
              font-weight: 700 !important;
            }
            html body [data-rcb-settings="1"] button[type="submit"]:hover {
              background-color: #007a5e !important;
            }
          `,
        }}
      />
      {children}
    </div>
  );
}
