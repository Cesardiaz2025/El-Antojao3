import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'EL ANTOJAO — Piqueteadero & Burguers Smash',
  description:
    'EL ANTOJAO · El Antojao Piqueteadero, Villamarlen 1 Manzana A casa 24 Frente al ISIMO. Pide en línea con Nequi, Bancolombia o WhatsApp.',
  openGraph: {
    title: 'EL ANTOJAO — Piqueteadero & Burguers Smash',
    description:
      'EL ANTOJAO · Villamarlen 1 Manzana A casa 24 Frente al ISIMO. Pide en línea con Nequi, Bancolombia o WhatsApp.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EL ANTOJAO — Piqueteadero & Burguers Smash',
    description:
      'EL ANTOJAO · Villamarlen 1 Manzana A casa 24 Frente al ISIMO.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body suppressHydrationWarning>
        {children}
        <Script
          src="https://unpkg.com/lenis@1.1.13/dist/lenis.min.js"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
