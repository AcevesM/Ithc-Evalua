# Plantillas de correo (Supabase → Authentication → Emails → Templates)

Los enlaces apuntan a `/auth/confirm` (flujo `token_hash`): funcionan aunque el correo
se abra en otro navegador o en el celular, y los escáneres de correo no gastan el enlace.

## Confirm signup

**Subject:** Confirma tu cuenta en ITCH//EVALÚA

```html
<h2>Confirma tu cuenta</h2>
<p>Gracias por registrarte en ITCH//EVALÚA. Da clic para verificar tu correo:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirmar mi cuenta</a></p>
<p>Si no fuiste tú, ignora este correo.</p>
```

## Magic link

**Subject:** Tu enlace para entrar a ITCH//EVALÚA

```html
<h2>Entra a ITCH//EVALÚA</h2>
<p>Da clic para iniciar sesión (el enlace se usa una sola vez):</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Iniciar sesión</a></p>
<p>Si no lo pediste, ignora este correo.</p>
```
