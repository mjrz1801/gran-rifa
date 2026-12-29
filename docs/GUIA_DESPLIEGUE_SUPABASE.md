# Guía de Conexión y Despliegue con Supabase

## 1. Esquema de Base de Datos (Supabase)
1. Crea un proyecto gratuito en [Supabase](https://supabase.com/dashboard).
2. Abre **SQL Editor** y ejecuta el contenido completo de [`supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql).
3. *(Opcional)* Si deseas precargar los 10 compradores de referencia del cartel, ejecuta [`supabase/seed.sql`](../supabase/seed.sql).

## 2. Usuario Administrador (Supabase Auth)
1. En el panel de Supabase ve a **Authentication → Users → Add user → Create new user**.
2. Registra el correo y contraseña del administrador y activa **Auto Confirm User**.

## 3. Conectar Variables de Entorno
- **En local:** copia `.env.example` a `.env` y rellena:
  ```env
  VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
  VITE_SUPABASE_ANON_KEY=eyJ...
  ```
- **En GitHub Pages (producción):**
  En el repositorio de GitHub ve a **Settings → Secrets and variables → Actions → Variables** y agrega:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  Al volver a ejecutar el workflow **Build, Test & Deploy to GitHub Pages**, la aplicación pasará automáticamente de *Modo Demo Local* a *Supabase Live*.
