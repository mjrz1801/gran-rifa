# Gran Rifa · Lotería del Niño — Web Pública & CRM Administrativo

Aplicación web full-stack moderna, responsiva y lista para producción para la gestión, venta, visualización pública de rifas y generación de sorteos bajo las reglas de la **Lotería del Niño**.

## Estructura del Proyecto

```text
RIFAS/
├── .github/workflows/deploy.yml       # CI/CD automático (tests + build + GitHub Pages)
├── config/deployment.json             # Registro centralizado de URLs, DB y despliegue
├── docs/                              # Documentación en formato Word (.docx) y referencias visuales
│   ├── 01_Arquitectura_y_Base_de_Datos.docx
│   ├── 02_Manual_de_Usuario_y_CRM.docx
│   ├── 03_Guia_Despliegue_y_Configuracion.docx
│   └── referencias/
├── public/images/                     # Arte de premios y soporte SPA (404.html)
├── src/
│   ├── components/
│   │   ├── admin/                     # CRM: métricas, ventas, comprobante, sorteo, config
│   │   ├── common/                    # Modal, StatusBadge, LoadingSpinner
│   │   └── public/                    # Cartel Hero, tablero interactivo, barra WhatsApp
│   ├── contexts/                      # AuthContext (Supabase Auth + fallback) y ToastContext
│   ├── lib/                           # Supabase, formateo, Lotería del Niño, WhatsApp
│   ├── pages/                         # PublicRafflePage (/), LoginPage (/login), AdminDashboardPage (/admin)
│   ├── services/                      # Repositorio dual Supabase RPC + Demo Local
│   └── types/                         # Tipos de dominio TypeScript
├── supabase/
│   ├── migrations/001_initial_schema.sql  # Tablas, UNIQUE, RLS y funciones RPC atómicas
│   └── seed.sql                           # Dataset de referencia (30 boletos / 10 compradores)
└── tests/                             # Pruebas automatizadas con Vitest
```

## Comandos

```bash
npm install        # Instalar dependencias
npm run dev        # Servidor de desarrollo local
npm test           # Ejecutar suite de pruebas (Vitest)
npm run typecheck  # Validación estricta TypeScript
npm run build      # Compilación de producción
```
