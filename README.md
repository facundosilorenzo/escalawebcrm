# Escala Web CRM

CRM de prospección para Escala Web (Málaga): busca pymes en Google Maps, puntúa la oportunidad de venderles una web y gestiona el contacto cumpliendo RGPD y LSSI.

Stack: Next.js 15 (App Router) + TypeScript + Tailwind, Supabase (PostgreSQL + Auth + RLS), desplegable en Vercel.

## Probarlo en local

```bash
npm install
cp .env.example .env.local   # opcional: sin claves arranca en modo demo
npm run dev
```

Abre http://localhost:3000. Sin variables de entorno verás el **modo demo** con negocios ficticios.

## Conectar datos reales

1. Crea un proyecto en [Supabase](https://supabase.com) y ejecuta `supabase/migrations/0001_init.sql` en *SQL Editor*.
2. Crea tu usuario en *Authentication > Users* (el primero queda como administrador).
3. Copia la URL y la anon key del proyecto en `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. En Google Cloud activa **Places API (New)**, crea una clave y ponla en `GOOGLE_PLACES_API_KEY` (restríngela a esa API).

La guía completa de claves y despliegue en Vercel llega al final del proyecto.

## Fases

- [x] A. Búsqueda y guardado de leads (lista, mapa, añadir individual y masivo, sin duplicados)
- [ ] B. CRM y pipeline (Kanban editable, ficha editable, filtros, CSV/Excel)
- [ ] C. Scoring con auditoría de la web (HTTPS, responsive, PageSpeed, formulario, WhatsApp)
- [ ] D. Plantillas y mensajes con IA
- [ ] E. Envío de emails y secuencias (solo con consentimiento)
- [ ] F. Panel de control
