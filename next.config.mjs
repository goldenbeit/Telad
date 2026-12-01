// The site moved to www.telad-group.com (24/11): the old Vercel addresses send every path there.
// (Preview deployments keep their own addresses.)
const OLD_HOSTS = ['telad.vercel.app', 'telad-khaki.vercel.app'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Security headers (1/12): no other site can show our pages inside a frame (tricks on /admin buttons),
  // the browser never guesses a file type, and other sites get only our domain as the referrer.
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ] }];
  },
  async redirects() {
    return OLD_HOSTS.map((host) => ({
      source: '/:path*',
      has: [{ type: 'host', value: host }],
      destination: 'https://www.telad-group.com/:path*',
      permanent: true,
    }));
  },
};

export default nextConfig;
