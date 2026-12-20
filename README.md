# Armain Perfumería — guía rápida

## 1) Firebase (una sola vez)
1. Authentication → Sign-in method → activar **Email/Contraseña**.
2. Authentication → Users → **Add user** (tu email + contraseña de administrador).
3. Firestore Database → Rules → pegar esto (cambiá el email por el tuyo) y **Publicar**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read: if true;
      allow write: if request.auth != null
                   && request.auth.token.email == "TU_EMAIL@ejemplo.com";
    }
  }
}
```
4. Authentication → Settings → Authorized domains → agregar tu dominio de Vercel.

## 2) Cloudinary (una sola vez)
Settings → Upload → Upload presets → **Add upload preset**:
nombre `armain_unsigned`, Signing mode **Unsigned** → Save.
(El API Secret NUNCA va en el sitio. Regenerálo porque se compartió en un chat.)

## 3) Publicar
Subí la carpeta a un repositorio de GitHub → en Vercel "Add New Project" → importá el repo → Deploy.
La tienda queda en `/` y el panel en `/admin.html`.

## 4) Primer uso
Entrá a `/admin.html` → Productos / Slides / WhatsApp.
