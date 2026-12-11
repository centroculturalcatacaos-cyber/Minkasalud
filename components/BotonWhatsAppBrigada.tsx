'use client';

import { MessageCircle } from 'lucide-react';

type BotonWhatsAppBrigadaProps = {
  label?: string;
  mensaje?: string;
  className?: string;
};

const NUMERO_BRIGADA = '51948263586';

const MENSAJE_DEFAULT =
  'Hola Brigada Médica Humanitaria / Minka Salud, necesito reportar una situación o pedir apoyo para el mapa de riesgo (FEN / salud / sector): ';

export default function BotonWhatsAppBrigada({
  label = 'WhatsApp Brigada (948 263 586)',
  mensaje = MENSAJE_DEFAULT,
  className = '',
}: BotonWhatsAppBrigadaProps) {
  const href = `https://wa.me/${NUMERO_BRIGADA}?text=${encodeURIComponent(mensaje)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 ${className}`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </a>
  );
}
