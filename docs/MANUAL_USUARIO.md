# Manual de Usuario — Gran Rifa & CRM

## 1. Web Pública (`/`)
1. Muestra la cabecera estilo cartel de la **Lotería del Niño**, organizador, patrocinador, premio principal, valor por participación, reglas del sorteo y barra de progreso en tiempo real.
2. En el tablero interactivo:
   - Los números **disponibles** se muestran en filas pastel y se pueden pulsar para añadir a la selección.
   - Los números **vendidos** muestran una cruz roja (`✕`) y permanecen bloqueados sin exponer ningún dato del comprador.
   - Usa el **buscador rápido**, los filtros (`Todos`, `Libres`, `Vendidos`) o el botón **Azar** para localizar boletos rápidamente.
3. Al elegir uno o más números aparece la barra flotante **Reservar por WhatsApp**, que calcula el importe total y abre `wa.me` con el mensaje prellenado para el administrador.

## 2. CRM Administrativo (`/login` → `/admin`)
1. Inicia sesión en `/login` con tu correo y contraseña de administrador.
2. **Métricas Superiores:** Visualiza en tiempo real Total Ingresado (con desglose Pagado vs Por confirmar), Monto Faltante, Números Vendidos (%) y Números Pendientes.
3. **Cargar Datos de Prueba:** Si la base de datos está vacía, el CRM muestra el botón **"Cargar datos de prueba"** para generar la rifa de ejemplo y 3 ventas iniciales (1 manual + 2 aleatorias).
4. **Registrar Venta:**
   - Completa nombre, teléfono y estado de pago (`Pagado`, `Sin confirmar`, `Pendiente de pago`).
   - Elige **Modo Manual** (clic en la mini cuadrícula) o **Modo Aleatorio** (introduce cantidad y el sistema asigna boletos libres al azar atómicamente).
5. **Tabla de Compradores:**
   - Busca por nombre, teléfono o número de boleto.
   - Haz clic en el estado de pago para alternarlo rápidamente.
   - Pulsa el ícono de WhatsApp para enviar el comprobante, **Ver** para abrir el comprobante imprimible, o **Eliminar** para cancelar la venta y liberar sus boletos.
6. **Menú Interno — Sorteo Lotería del Niño:**
   - Ingresa los números de 5 cifras del 1.º y 2.º premio de la Lotería del Niño o pulsa **Simular Bombo Aleatorio**.
   - El sistema resalta las cifras extraídas, muestra los ganadores con botón directo de WhatsApp y permite guardar el acta en el historial.
7. **Configurar Rifa:** Edita título, premio, imagen, precio, moneda, total de números (100, 200, 500 o 1.000), fecha del sorteo, WhatsApp y textos de reglas en cualquier momento.
