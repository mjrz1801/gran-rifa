export type EstadoPago = 'pagado' | 'sin_confirmar' | 'pendiente_pago';
export type ModoAsignacion = 'manual' | 'aleatorio';
export type ModoSorteo = 'oficial' | 'simulado';

export interface Rifa {
  id: string;
  titulo: string;
  subtitulo: string;
  descripcion: string;
  imagen_url: string;
  precio_boleto: number;
  moneda: string;
  total_numeros: number;
  fecha_sorteo: string;
  whatsapp_contacto: string;
  organizador: string;
  organizador_logo_url?: string;
  patrocinador: string;
  patrocinador_logo_url?: string;
  regla_primer_premio: string;
  regla_segundo_premio: string;
  activa: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Venta {
  id: string;
  rifa_id: string;
  nombre_comprador: string;
  telefono: string;
  cantidad_numeros: number;
  monto_total: number;
  estado_pago: EstadoPago;
  modo_asignacion: ModoAsignacion;
  notas?: string | null;
  created_at: string;
}

export interface NumeroVendido {
  id: string;
  rifa_id: string;
  venta_id: string;
  numero: number;
  created_at?: string;
}

export interface VentaConNumeros extends Venta {
  numeros: number[];
}

export interface SorteoLoteriaNino {
  id: string;
  rifa_id: string;
  primer_premio_loteria: string;
  segundo_premio_loteria: string;
  numero_ganador_1: number;
  numero_ganador_2: number;
  ganador_1_venta_id: string | null;
  ganador_2_venta_id: string | null;
  ganador_1_nombre: string | null;
  ganador_2_nombre: string | null;
  modo_generacion: ModoSorteo;
  notas?: string | null;
  created_at: string;
}

export interface DashboardMetrics {
  valorTotalRifa: number;
  totalIngresado: number;
  montoPagado: number;
  montoPorConfirmar: number;
  montoFaltante: number;
  numerosVendidos: number;
  numerosPendientes: number;
  porcentajeVendido: number;
}

export interface CreateManualSaleInput {
  rifa_id: string;
  nombre_comprador: string;
  telefono: string;
  numeros: number[];
  estado_pago?: EstadoPago;
  notas?: string;
}

export interface CreateRandomSaleInput {
  rifa_id: string;
  nombre_comprador: string;
  telefono: string;
  cantidad: number;
  estado_pago?: EstadoPago;
  notas?: string;
}

export interface RifaConfigInput {
  titulo: string;
  subtitulo: string;
  descripcion: string;
  imagen_url: string;
  precio_boleto: number;
  moneda: string;
  total_numeros: number;
  fecha_sorteo: string;
  whatsapp_contacto: string;
  organizador: string;
  organizador_logo_url?: string;
  patrocinador: string;
  patrocinador_logo_url?: string;
  regla_primer_premio: string;
  regla_segundo_premio: string;
  activa: boolean;
}

export interface PublicRaffleData {
  rifa: Rifa | null;
  soldNumbers: number[];
}

export interface AdminDashboardData {
  rifas: Rifa[];
  activeRifa: Rifa | null;
  ventas: VentaConNumeros[];
  soldNumbers: number[];
  sorteos: SorteoLoteriaNino[];
}
