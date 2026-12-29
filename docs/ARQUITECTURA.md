# Arquitectura del Sistema — Gran Rifa & CRM Lotería del Niño

## 1. Visión General
La plataforma separa estrictamente la experiencia pública de alta conversión (`/`) del panel CRM administrativo protegido (`/admin`, con autenticación en `/login`), garantizando privacidad absoluta de los compradores y consistencia atómica en la asignación de boletos.

## 2. Stack Tecnológico
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React, React Router v7.
- **Backend y Base de Datos:** Supabase (PostgreSQL 15+, Supabase Auth, Row Level Security y funciones PL/pgSQL RPC).
- **Pruebas:** Vitest (pruebas unitarias y de integración).
- **CI/CD y Publicación:** GitHub Actions → GitHub Pages (`https://mjrz1801.github.io/gran-rifa/`).

## 3. Modelo de Datos y Seguridad (RLS)
Definido en [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql):

| Tabla | Lectura Pública (`anon`) | Escritura / Gestión (`authenticated`) | Notas Clave |
| :--- | :--- | :--- | :--- |
| `rifas` | Permitida (`SELECT`) | Completa (`INSERT/UPDATE/DELETE`) | Configuración de premio, precio, inventario, WhatsApp y reglas |
| `numeros_vendidos` | Permitida (`SELECT`) | Completa | `UNIQUE (rifa_id, numero)` impide duplicados a nivel motor DB |
| `ventas` | **BLOQUEADA** | Completa | Contiene `nombre_comprador` y `telefono`; jamás se expone a `anon` |
| `sorteos` | **BLOQUEADA** | Completa | Registro histórico de sorteos Lotería del Niño |

### Prevención de Condiciones de Carrera (Concurrencia)
Las funciones RPC `registrar_venta_manual` y `registrar_venta_aleatoria` ejecutan un bloqueo pesimista (`SELECT ... FROM rifas WHERE id = ... FOR UPDATE`) antes de verificar disponibilidad e insertar boletos. Esto garantiza que dos ventas simultáneas nunca puedan tomar el mismo número ni en modo manual ni en modo aleatorio.

Al eliminar una venta (`DELETE FROM ventas`), la clave foránea `ON DELETE CASCADE` en `numeros_vendidos` libera automáticamente los números para la web pública.

## 4. Regla de Sorteo Lotería del Niño
Implementada en [`src/lib/loteriaNino.ts`](../src/lib/loteriaNino.ts) y en el módulo interno [`LoteriaNinoDraw.tsx`](../src/components/admin/LoteriaNinoDraw.tsx):
- **Primer Par (1.º Premio):** Toma las **dos últimas cifras** del Primer Premio oficial de 5 cifras (ej. `78908` → `08`). Para rifas de 1.000 números se adapta a las 3 últimas cifras.
- **Segundo Par (2.º Premio):** Toma las **dos primeras cifras** del Segundo Premio oficial de 5 cifras (ej. `06766` → `06`). Para rifas de 1.000 números se adapta a las 3 primeras cifras.
- Permite ingresar los números oficiales del 6 de enero o simular un bombo aleatorio, resolviendo automáticamente el comprador ganador o indicando si el boleto está vacante.
