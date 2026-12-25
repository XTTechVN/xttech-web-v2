import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import { AppUpdateModal } from '@/components';
import { AppToaster } from '@/components/app-toaster';
import { SlideCurtainTransition } from '@/components/slide-curtain';
import { BASE_SITE_URL, FB_PIXEL_ID, PAGE_SEO_META, SEO_CONFIG, SEO_KEYWORDS, isProductionIndexingAllowed } from '@/config';
import { QueryProvider } from '@/contexts';

import './globals.css';

const geistMono = localFont({
  src: '../../public/fonts/geist-mono-latin.woff2',
  variable: '--font-geist-mono',
  display: 'swap',
});

const beVietnam = localFont({
  src: [
    { path: '../../public/fonts/be-vietnam-pro-400.ttf', weight: '400', style: 'normal' },
    { path: '../../public/fonts/be-vietnam-pro-500.ttf', weight: '500', style: 'normal' },
    { path: '../../public/fonts/be-vietnam-pro-600.ttf', weight: '600', style: 'normal' },
  ],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const lexend = localFont({
  src: [
    {
      path: '../../public/fonts/lexend-vietnamese.woff2',
      style: 'normal',
    },
    {
      path: '../../public/fonts/lexend-latin.woff2',
      style: 'normal',
    },
  ],
  variable: '--font-lexend',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: SEO_CONFIG.themeColor,
};

const allowIndex = isProductionIndexingAllowed();

export const metadata: Metadata = {
  metadataBase: new URL(BASE_SITE_URL),
  applicationName: SEO_CONFIG.siteName,
  title: {
    default: PAGE_SEO_META.home.title,
    template: SEO_CONFIG.titleTemplate,
  },
  description: PAGE_SEO_META.home.description,
  keywords: SEO_KEYWORDS,
  authors: [{ name: SEO_CONFIG.siteName, url: BASE_SITE_URL }],
  creator: SEO_CONFIG.siteName,
  publisher: SEO_CONFIG.legalName,
  category: 'business',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: SEO_CONFIG.locale,
    url: BASE_SITE_URL,
    siteName: SEO_CONFIG.siteName,
    title: PAGE_SEO_META.home.title,
    description: PAGE_SEO_META.home.description,
    images: [
      {
        url: SEO_CONFIG.defaultOgImage,
        width: SEO_CONFIG.defaultOgImageWidth,
        height: SEO_CONFIG.defaultOgImageHeight,
        alt: SEO_CONFIG.brandTitle,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_SEO_META.home.title,
    description: PAGE_SEO_META.home.description,
    images: [SEO_CONFIG.defaultOgImage],
  },
  robots: allowIndex
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      }
    : {
        index: false,
        follow: false,
      },
  verification: {
    google: 'wkh7Hi792MQ5-_HPPSn7epZUryUcQfwVJZwIxNT5R4k',
  },
  other: {
    'facebook-domain-verification': 'bdvtycdcy863x260asdrime4wdi3n0',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'XTTech ERP',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/favicon/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-scroll-behavior="smooth"
      className={`${lexend.variable} ${beVietnam.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
      suppressHydrationWarning
    >
      <body className="bg-white antialiased min-h-screen" suppressHydrationWarning>
        {FB_PIXEL_ID ? (
          <>
            <Script id="meta-pixel" strategy="afterInteractive">
              {`
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${FB_PIXEL_ID}');
                fbq('track', 'PageView');
              `}
            </Script>
            <noscript>
              <img
                height="1"
                width="1"
                style={{ display: 'none' }}
                src={`https://www.facebook.com/tr?id=${FB_PIXEL_ID}&ev=PageView&noscript=1`}
                alt=""
              />
            </noscript>
          </>
        ) : null}
        <QueryProvider>
          {children}
          <AppToaster />
          <AppUpdateModal />
          <SlideCurtainTransition />
        </QueryProvider>
      </body>
    </html>
  );
}
