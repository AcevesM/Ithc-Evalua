# Plantillas de correo (OPCIONAL — requiere SMTP propio)

Con las plantillas **predeterminadas** de Supabase la confirmación ya funciona en cualquier
dispositivo: los correos se piden con el flujo implícito (`lib/supabase/email-client.ts`) y
`/auth/confirm` guarda la sesión que viene en el enlace.

Supabase solo deja editar plantillas si configuras **SMTP propio** (Authentication → Emails →
Configurar SMTP; p. ej. Resend o Brevo). Si lo haces, usa estas: el enlace con `token_hash`
pide un clic en `/auth/confirm`, así los escáneres de correo (Outlook/Office 365) no gastan el enlace.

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
