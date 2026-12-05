import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Minka Salud | Solidaridad médica directa y transparente',
  description: 'El 100% de tu donación va directo al tratamiento médico verificado.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}