import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-extrabold text-[#0B1F3A]">
            Minka Salud · Una iniciativa de la Brigada Médica
          </p>
          <p className="max-w-xl text-[11px] leading-relaxed text-slate-500">
            Coordinación comunitaria, alerta temprana y botiquines de última milla en Catacaos y el
            norte. La orientación de los nodos apoya la prevención y logística; no reemplaza la
            evaluación ni receta médica.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-700">
          <Link href="/" className="hover:text-orange-600">
            Campañas
          </Link>
          <Link href="/red-territorial" className="hover:text-orange-600">
            Red Territorial
          </Link>
          <Link href="/emergencia" className="hover:text-orange-600">
            Reportar Emergencia
          </Link>
          <Link href="/territorio" className="hover:text-orange-600">
            Comando
          </Link>
        </div>
      </div>
    </footer>
  );
}
