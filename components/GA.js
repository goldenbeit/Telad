import Script from 'next/script';

// Google Analytics 4 (25/11, every public page since 1/12): the home page, the plot and area pages, and the 404 page.
// Never on /admin.
export const GA_ID = 'G-3HWDVQZTQB';
export default function GA() {
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}</Script>
    </>
  );
}
