import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Save } from 'lucide-react';
import type { Rifa, RifaConfigInput } from '../../types/database';
import { raffleService } from '../../services/raffleService';
import { useToast } from '../../contexts/ToastContext';
import { Modal } from '../common/Modal';

interface RaffleConfigModalProps {
  open: boolean;
  rifa: Rifa | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function toDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '2027-01-06T12:00';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function RaffleConfigModal({ open, rifa, onClose, onSaved }: RaffleConfigModalProps) {
  const [titulo, setTitulo] = useState('');
  const [subtitulo, setSubtitulo] = useState('LOTERÍA DEL NIÑO');
  const [descripcion, setDescripcion] = useState('');
  const [imagenUrl, setImagenUrl] = useState('./images/premio-zapatillas-puma.jpg');
  const [precioBoleto, setPrecioBoleto] = useState('2');
  const [moneda, setMoneda] = useState('€');
  const [totalNumeros, setTotalNumeros] = useState('100');
  const [fechaSorteo, setFechaSorteo] = useState('2027-01-06T12:00');
  const [whatsappContacto, setWhatsappContacto] = useState('34600123456');
  const [organizador, setOrganizador] = useState('Amigos del Fútbol');
  const [patrocinador, setPatrocinador] = useState('Sabores del Inka');
  const [regla1, setRegla1] = useState('Las dos últimas cifras del primer premio');
  const [regla2, setRegla2] = useState('Las dos primeras cifras del segundo premio');
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    if (!open) return;
    if (rifa) {
      setTitulo(rifa.titulo);
      setSubtitulo(rifa.subtitulo || 'LOTERÍA DEL NIÑO');
      setDescripcion(rifa.descripcion);
      setImagenUrl(rifa.imagen_url);
      setPrecioBoleto(String(rifa.precio_boleto));
      setMoneda(rifa.moneda || '€');
      setTotalNumeros(String(rifa.total_numeros));
      setFechaSorteo(toDatetimeLocal(rifa.fecha_sorteo));
      setWhatsappContacto(rifa.whatsapp_contacto || '');
      setOrganizador(rifa.organizador || 'Amigos del Fútbol');
      setPatrocinador(rifa.patrocinador || 'Sabores del Inka');
      setRegla1(rifa.regla_primer_premio || 'Las dos últimas cifras del primer premio');
      setRegla2(rifa.regla_segundo_premio || 'Las dos primeras cifras del segundo premio');
    } else {
      setTitulo('2 PARES DE ZAPATILLAS DE FÚTBOL PUMA');
      setSubtitulo('LOTERÍA DEL NIÑO');
      setDescripcion(
        'Gran Rifa organizada con total transparencia vinculada a los premios oficiales de la Lotería del Niño.'
      );
      setImagenUrl('./images/premio-zapatillas-puma.jpg');
      setPrecioBoleto('2');
      setMoneda('€');
      setTotalNumeros('100');
      setFechaSorteo('2027-01-06T12:00');
      setWhatsappContacto('34600123456');
      setOrganizador('Amigos del Fútbol');
      setPatrocinador('Sabores del Inka');
      setRegla1('Las dos últimas cifras del primer premio');
      setRegla2('Las dos primeras cifras del segundo premio');
    }
  }, [open, rifa]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload: RifaConfigInput = {
      titulo: titulo.trim(),
      subtitulo: subtitulo.trim() || 'LOTERÍA DEL NIÑO',
      descripcion: descripcion.trim(),
      imagen_url: imagenUrl.trim(),
      precio_boleto: parseFloat(precioBoleto),
      moneda: moneda.trim() || '€',
      total_numeros: parseInt(totalNumeros, 10),
      fecha_sorteo: new Date(fechaSorteo).toISOString(),
      whatsapp_contacto: whatsappContacto.trim(),
      organizador: organizador.trim(),
      patrocinador: patrocinador.trim(),
      regla_primer_premio: regla1.trim(),
      regla_segundo_premio: regla2.trim(),
      activa: true,
    };

    try {
      setSaving(true);
      await raffleService.saveRaffleConfig(rifa?.id ?? null, payload);
      showToast('Configuración de la rifa guardada correctamente.', 'success');
      await onSaved();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo guardar la configuración.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={rifa ? 'Configuración de la Rifa' : 'Crear Nueva Rifa'}
      subtitle="Personaliza el premio, precio, inventario, WhatsApp y reglas visibles en la web pública."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Título del premio *
            </label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. 2 PARES DE ZAPATILLAS DE FÚTBOL PUMA"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Cabecera / Evento
            </label>
            <input
              type="text"
              value={subtitulo}
              onChange={(e) => setSubtitulo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              WhatsApp de contacto (con código país)
            </label>
            <input
              type="text"
              value={whatsappContacto}
              onChange={(e) => setWhatsappContacto(e.target.value)}
              placeholder="Ej. 34600123456"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Descripción del premio
            </label>
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              URL de la imagen del premio
            </label>
            <input
              type="text"
              value={imagenUrl}
              onChange={(e) => setImagenUrl(e.target.value)}
              placeholder="https://... o ./images/premio-zapatillas-puma.jpg"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Precio por boleto *
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={precioBoleto}
                onChange={(e) => setPrecioBoleto(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold focus:border-[#0E1F36] focus:outline-none"
              />
              <select
                value={moneda}
                onChange={(e) => setMoneda(e.target.value)}
                aria-label="Moneda"
                className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-sm font-bold"
              >
                <option value="€">€</option>
                <option value="$">$</option>
                <option value="S/">S/</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Total de números *
            </label>
            <select
              value={['100', '200', '500', '1000'].includes(totalNumeros) ? totalNumeros : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setTotalNumeros(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold focus:border-[#0E1F36] focus:outline-none"
            >
              <option value="100">100 números (00 al 99)</option>
              <option value="200">200 números (000 al 199)</option>
              <option value="500">500 números (000 al 499)</option>
              <option value="1000">1.000 números (000 al 999)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Fecha del sorteo *
            </label>
            <input
              type="datetime-local"
              required
              value={fechaSorteo}
              onChange={(e) => setFechaSorteo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Organiza
            </label>
            <input
              type="text"
              value={organizador}
              onChange={(e) => setOrganizador(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Patrocina
            </label>
            <input
              type="text"
              value={patrocinador}
              onChange={(e) => setPatrocinador(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Regla Primer Par
            </label>
            <input
              type="text"
              value={regla1}
              onChange={(e) => setRegla1(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Regla Segundo Par
            </label>
            <input
              type="text"
              value={regla2}
              onChange={(e) => setRegla2(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-[#F5C451] font-bold px-5 py-2.5 text-sm shadow cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Guardar Configuración</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
