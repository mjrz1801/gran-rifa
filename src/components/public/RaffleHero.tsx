import { useState } from 'react';
import { Calendar, Shield, Award, Ticket, Trophy } from 'lucide-react';
import type { Rifa } from '../../types/database';
import { formatCurrency, formatDrawDateBanner, resolveAssetUrl } from '../../lib/formatters';

interface RaffleHeroProps {
  rifa: Rifa;
  soldCount: number;
}

function BrandLogoBadge({
  roleLabel,
  name,
  logoUrl,
  fallbackIcon,
}: {
  roleLabel: string;
  name: string;
  logoUrl: string;
  fallbackIcon: 'organizer' | 'sponsor';
}) {
  const [imgError, setImgError] = useState(false);
  const resolved = resolveAssetUrl(logoUrl);

  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-2xl bg-white p-1.5 shadow-lg border-2 border-[#F5C451]/80 flex items-center justify-center overflow-hidden">
        {resolved && !imgError ? (
          <img
            src={resolved}
            alt={`${roleLabel}: ${name}`}
            onError={() => setImgError(true)}
            className="w-full h-full object-contain rounded-xl"
          />
        ) : fallbackIcon === 'organizer' ? (
          <Shield className="w-9 h-9 text-[#0B1E3D]" />
        ) : (
          <Award className="w-9 h-9 text-[#0B1E3D]" />
        )}
      </div>
      <span className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.2em] uppercase text-[#F5C451]">
        {roleLabel}
      </span>
      <span className="text-xs font-bold leading-tight text-white max-w-[130px]">{name}</span>
    </div>
  );
}

export function RaffleHero({ rifa, soldCount }: RaffleHeroProps) {
  const remaining = Math.max(0, rifa.total_numeros - soldCount);
  const progress =
    rifa.total_numeros > 0 ? Math.min(100, Math.round((soldCount / rifa.total_numeros) * 100)) : 0;

  const organizerLogo = rifa.organizador_logo_url || './images/logo-organiza.png';
  const sponsorLogo = rifa.patrocinador_logo_url || './images/logo-patrocina.png';

  return (
    <section className="overflow-hidden rounded-3xl bg-white shadow-xl border border-slate-200/80">
      {/* Cabecera estilo cartel oficial Lotería del Niño con logos Organiza y Patrocina */}
      <div className="navy-poster-bg relative px-4 pt-6 pb-7 sm:px-8 text-white">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-300 via-[#F5C451] to-amber-300" />

        {/* Desktop: 3 columnas (Organiza | Título Central | Patrocina) */}
        <div className="grid grid-cols-1 sm:grid-cols-[145px_1fr_145px] items-center gap-5">
          <div className="hidden sm:flex justify-center">
            <BrandLogoBadge
              roleLabel="Organiza"
              name={rifa.organizador || 'Organizador'}
              logoUrl={organizerLogo}
              fallbackIcon="organizer"
            />
          </div>

          {/* Título Central */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#F5C451]">
              <span className="h-[2px] w-6 bg-[#F5C451]/80 rounded-full" />
              <span>{rifa.subtitulo || 'LOTERÍA DEL NIÑO'}</span>
              <span className="h-[2px] w-6 bg-[#F5C451]/80 rounded-full" />
            </div>

            <h1 className="font-poster mt-1 text-5xl sm:text-6xl font-bold tracking-wide leading-none drop-shadow-md">
              <span className="text-white">GRAN </span>
              <span className="text-[#F5C451]">RIFA</span>
            </h1>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 border border-amber-300/30 px-4 py-1 text-xs sm:text-sm font-bold tracking-wider text-amber-200">
              <Calendar className="w-4 h-4 text-[#F5C451]" />
              <span>{formatDrawDateBanner(rifa.fecha_sorteo)}</span>
            </div>

            {/* Móvil: ambos logos visibles lado a lado debajo de la fecha */}
            <div className="mt-5 grid grid-cols-2 gap-4 sm:hidden pt-4 border-t border-white/15">
              <BrandLogoBadge
                roleLabel="Organiza"
                name={rifa.organizador || 'Organizador'}
                logoUrl={organizerLogo}
                fallbackIcon="organizer"
              />
              <BrandLogoBadge
                roleLabel="Patrocina"
                name={rifa.patrocinador || 'Patrocinador'}
                logoUrl={sponsorLogo}
                fallbackIcon="sponsor"
              />
            </div>
          </div>

          <div className="hidden sm:flex justify-center">
            <BrandLogoBadge
              roleLabel="Patrocina"
              name={rifa.patrocinador || 'Patrocinador'}
              logoUrl={sponsorLogo}
              fallbackIcon="sponsor"
            />
          </div>
        </div>
      </div>

      {/* Franja Dorada del Premio Principal */}
      <div className="bg-gradient-to-r from-[#F9CC5B] via-[#FBD574] to-[#F5C146] px-4 py-3 text-center border-y border-amber-400/70">
        <p className="font-poster text-xl sm:text-2xl font-bold uppercase tracking-wide text-[#081A38]">
          {rifa.titulo}
        </p>
      </div>

      {/* Imagen del Premio + Descripción + Barra de Progreso */}
      <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl bg-[#0A1D3D] aspect-[4/3] shadow-md border border-slate-200">
            {rifa.imagen_url ? (
              <img
                src={resolveAssetUrl(rifa.imagen_url)}
                alt={rifa.titulo}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-amber-300 gap-2">
                <Trophy className="w-12 h-12" />
                <span className="text-xs uppercase tracking-wider font-semibold">Premio Principal</span>
              </div>
            )}
            <div className="absolute bottom-3 left-3 inline-flex items-center overflow-hidden rounded-lg shadow-lg border border-amber-300/70">
              <span className="bg-[#F5C451] text-[#081A38] font-extrabold px-3 py-1 text-sm">
                {formatCurrency(rifa.precio_boleto, rifa.moneda)}
              </span>
              <span className="bg-[#0B1E3D]/95 text-white font-semibold px-2.5 py-1 text-[11px] uppercase tracking-wider">
                por participación
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {rifa.descripcion || 'Consulta los números disponibles en tiempo real y participa en nuestra Gran Rifa.'}
          </p>

          {/* Reglas del Sorteo Lotería del Niño */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200/90 p-3.5">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B1E3D] text-[#F5C451] text-xs font-extrabold">
                1
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#0B1E3D]">
                  Primer Par
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {rifa.regla_primer_premio || 'Las dos últimas cifras del primer premio'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F5C451] text-[#0B1E3D] text-xs font-extrabold">
                2
              </span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#0B1E3D]">
                  Segundo Par
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {rifa.regla_segundo_premio || 'Las dos primeras cifras del segundo premio'}
                </p>
              </div>
            </div>
          </div>

          {/* Barra de Progreso de Boletos Vendidos */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                <Ticket className="w-4 h-4 text-[#0B1E3D]" />
                Progreso de la rifa:{' '}
                <strong className="text-[#0B1E3D]">{progress}% vendido</strong>
              </span>
              <span className="font-semibold text-emerald-700">
                {remaining} de {rifa.total_numeros} disponibles
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0E2A57] via-blue-700 to-[#F5C451] transition-all duration-500"
                style={{ width: `${Math.max(progress, soldCount > 0 ? 4 : 0)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
