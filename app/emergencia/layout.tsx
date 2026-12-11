import type { Metadata } from 'next';

const TITULO_EMERGENCIA =
  'Minka Salud | Brigada Medica Humanitaria · Registra Emergencia de tu sector | Fenomeno El Niño';

export const metadata: Metadata = {
  title: TITULO_EMERGENCIA,
  description:
    'Aviso rápido de emergencias, lluvias, crecida de río, criaderos o fiebre/dengue por sector con la Brigada Médica Humanitaria.',
  openGraph: {
    title: TITULO_EMERGENCIA,
    description:
      'Aviso rápido de emergencias, lluvias, crecida de río, criaderos o fiebre/dengue por sector con la Brigada Médica Humanitaria.',
    type: 'website',
  },
};

export default function EmergenciaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
