import Script from "next/script";

const siteUrl = "https://royal-cricket-bedauli.vercel.app";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SportsOrganization",
      "@id": `${siteUrl}/#organization`,
      name: "Royal Cricket Bedauli",
      url: siteUrl,
      logo: `${siteUrl}/royal-cricket-logo.png`,
      sport: "Cricket",
      description:
        "Royal Cricket Bedauli, Bedauli, Kapilvastu, Nepal. Live cricket scores, tournaments, teams and players.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bedauli",
        addressRegion: "Kapilvastu",
        addressCountry: "NP"
      }
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Royal Cricket Bedauli",
      url: siteUrl,
      publisher: {
        "@id": `${siteUrl}/#organization`
      },
      inLanguage: ["en", "hi", "ne"]
    }
  ]
};

export default function SiteEnhancements() {
  return (
    <>
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-L34C11HV43"
        strategy="afterInteractive"
      />
      <Script id="royal-ga4" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', 'G-L34C11HV43');
        `}
      </Script>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c")
        }}
      />
    </>
  );
}
