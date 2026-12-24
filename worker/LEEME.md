# Versión web privada

`index.mjs` pide un código antes de entregar la app. El código es el secreto `CODIGO` de Cloudflare (mínimo 10 caracteres, sin espacios al principio ni al final) y no se guarda en el repositorio. Si falta o es corto, no entra nadie.

- Generar la app: `npm run build:web`
- Cambiar el código: `npx wrangler secret put CODIGO`. Al cambiarlo se cierran todas las sesiones; los datos y la app ya instalada se conservan.
- Publicar: `npx wrangler deploy`
