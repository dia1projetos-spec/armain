# Armain Perfumería — guía rápida

El sitio funciona en **Vercel** (las páginas para Google se generan en el servidor con `api/ssr.js`).
Importante: subí TODA la carpeta (incluida `api/` y `vercel.json`).

> **Si ya tenías una versión anterior en GitHub: BORRÁ el archivo `index.html` viejo** (la página de inicio ahora la genera `api/ssr.js`). Si queda, el sitio se ve roto.

> El dominio canónico está fijado en `api/ssr.js` (`https://www.armainperfumeria.com`). Para cambiarlo, definí la variable de entorno `SITE_URL` en Vercel.

## 1) Firebase (una sola vez)
1. Authentication → Sign-in method → activar **Email/Contraseña**.
2. Authentication → Users → **Add user** (tu email de administrador).
3. Firestore Database → Rules → pegar y **Publicar**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read: if true;
      allow write: if request.auth != null
                   && request.auth.token.email == "admin@armain.com";
    }
  }
}
```
4. Authentication → Settings → Authorized domains → agregar tu dominio de Vercel.

## 2) Cloudinary (una sola vez)
Settings → Upload → Upload presets → Add: nombre `armain_unsigned`, Signing mode **Unsigned**.
(Regenerá el API Secret: se compartió en un chat. El sitio no lo usa.)

## 3) Publicar
GitHub → Vercel "Add New Project" → importar el repo → Deploy.
Los cambios del panel se ven en la tienda en en unos 30 segundos (caché).

## 4) SEO y GEO (hacelo una vez publicado)
- **Google Search Console**: agregá tu dominio y enviá `https://TU-DOMINIO/sitemap.xml`.
- **Bing Webmaster Tools**: importá el sitio desde Search Console (alimenta a ChatGPT y Copilot).
- El sitio ya incluye: `robots.txt` (permite a Google y a los rastreadores de IA), `sitemap.xml` y `llms.txt` automáticos,
  datos estructurados (Product, Organization, BreadcrumbList, FAQPage, BlogPosting), URLs limpias, títulos y descripciones por página.
- Buenas prácticas al cargar contenido: descripciones únicas y completas por perfume, categorías con texto,
  un artículo de blog por semana enlazando a tus perfumes, y preguntas frecuentes en las landings.

## Regla del proyecto: actualización automática por versión
Cada vez que se entrega una versión nueva, se cambia el número en `version.json`.
Las páginas comparan su versión con la publicada y, solo si cambió, se recargan solas (una vez).
No hay recargas periódicas. Mantener este comportamiento y subir `version.json` en cada entrega.

## Página de inicio (rediseño mobile-first)
- La home se genera en `api/ssr.js` (`home()`); estilos en `css/home.css`; interacción en `js/store.js`.
- No toca el panel admin ni el modelo de datos. Los resúmenes de las tarjetas, las etiquetas de marca/categoría y los grupos del panel «Ver todas» se calculan en el front con los datos actuales.
- Diagnóstico rápido: abrir `/api/ssr?r=debug` muestra, por cada perfume, la etiqueta y el resumen que se verán en la tarjeta, y el grupo asignado a cada categoría.
