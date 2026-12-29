import type { EstadoPago } from '../../types/database';

const STATUS_MAP: Record<EstadoPago, { label: string; classes: string }> = {
  pagado: {
    label: 'Pagado',
    classes: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
  },
  sin_confirmar: {
    label: 'Sin confirmar',
    classes: 'bg-amber-100/90 text-amber-800 border-amber-200',
  },
  pendiente_pago: {
    label: 'Pendiente de pago',
    classes: 'bg-orange-100/90 text-orange-800 border-orange-200',
  },
};

export function StatusBadge({
  status,
  onClick,
}: {
  status: EstadoPago;
  onClick?: () => void;
}) {
  const meta = STATUS_MAP[status] ?? STATUS_MAP.sin_confirmar;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title="Haz clic para cambiar estado de pago"
        className={`inline-flex items-center justify-center min-w-[126px] rounded-full border px-3 py-1 text-xs font-semibold transition-transform hover:scale-[1.03] cursor-pointer ${meta.classes}`}
      >
        {meta.label}
      </button>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[126px] rounded-full border px-3 py-1 text-xs font-semibold ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
