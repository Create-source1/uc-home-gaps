/** @type {import('next').NextConfig} */
const nextConfig = {
  // Make sure the hand-built catalogue ships with the API routes on Vercel.
  outputFileTracingIncludes: { "/api/*": ["./data/**"] },
};
export default nextConfig;
