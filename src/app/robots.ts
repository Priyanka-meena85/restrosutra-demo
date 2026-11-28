import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:4567';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/menu/', '/llms.txt'],
        disallow: [
          '/api/',
          '/admin',
          '/dashboard',
          '/kitchen',
          '/kds',
          '/waiter',
          '/branches',
          '/menu-manager',
          '/customers',
          '/billing',
          '/settings',
          '/owner',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
