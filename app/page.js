import Market from '@/components/Market';
import HomeIndex from '@/components/HomeIndex';
import GA from '@/components/GA';

export const revalidate = 300;
// 1/12: the home page is written without a final slash everywhere (canonical, sitemap, schema), as Next.js prints it
export const metadata = { alternates: { canonical: '/' } };

export default function Home() {
  return (
    <>
      <GA />
      {/* hides the crawlable list (HomeIndex) at once in a browser that runs scripts, before it can flash on screen */}
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js-site')" }} />
      <Market />
      <HomeIndex />
    </>
  );
}
