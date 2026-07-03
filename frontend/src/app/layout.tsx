import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Udyam Registration | MSME Ministry, Government of India',
  description:
    'Register your Micro, Small & Medium Enterprise online. Free, paperless Udyam registration for new entrepreneurs. Step-by-step Aadhaar & PAN verification.',
  keywords: 'Udyam registration, MSME registration, small business India, Aadhaar verification, PAN validation',
  authors: [{ name: 'Ministry of MSME, Government of India' }],
  robots: 'index, follow',
  openGraph: {
    title: 'Udyam Registration – MSME Portal',
    description: 'Register your MSME enterprise online with Aadhaar & PAN verification.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {children}
      </body>
    </html>
  );
}
