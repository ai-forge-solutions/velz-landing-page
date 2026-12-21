# Recursos descargables y newsletter

Recursos de los vídeos de YouTube que se entregan a cambio del email, en `velz.io/recursos/<slug>`.

## Cómo funciona

1. La persona entra desde el enlace del vídeo, deja su nombre y su email y, si quiere, marca la casilla de la newsletter.
2. `netlify/functions/resources.js` guarda la petición en Supabase (`content_resource_requests`, proyecto velz-outreach).
3. Envía con Resend un email con el enlace de descarga. Siempre se envía: es transaccional.
4. Solo si marcó la casilla, la da de alta como contacto en Resend (Audience). Las newsletters se envían desde Resend → Broadcasts, que añade el enlace de baja. El texto y la versión del consentimiento quedan guardados como prueba.
5. GA4 registra `generate_lead` con `form_id = resource-form`, `resource_slug` y `utm_content`.

Antispam: un campo oculto para bots y un máximo de 5 peticiones por email y hora.

## Publicar un recurso nuevo

1. **Sube el archivo** en Supabase → Storage → bucket `resources` (privado). Por ejemplo `plantilla-presupuesto/v1.pdf`.
   Si el recurso es una plantilla de Google Sheets, no hace falta subir nada: usa su enlace `.../copy` como `external_url`.
2. **Crea la fila** en la tabla `content_resources` (Table editor o SQL):

   ```sql
   insert into content_resources (slug, title, summary, description, format_label, file_path, youtube_video_id, published)
   values (
     'plantilla-presupuesto',
     'Plantilla de presupuesto de medios por escenarios',
     'La hoja que uso en el vídeo para repartir presupuesto entre canales.',
     'Primer párrafo de descripción.

   Segundo párrafo (separa párrafos con una línea en blanco).',
     'Plantilla',
     'plantilla-presupuesto/v1.pdf',
     'ID_DEL_VIDEO',
     true
   );
   ```

   - `slug`: solo minúsculas, números y guiones. Es la URL.
   - `cover_image_url` (opcional): imagen 16:9, solo en la página del recurso. En `/recursos` se ve su gema.
   - La gema se asigna sola a partir del `slug`. Para elegirla, añade el slug a `BY_SLUG` en `src/components/Gem.jsx`.
   - `sort_order`: orden en `/recursos` (de menor a mayor).
   - `published = false` lo oculta sin borrarlo.
3. **En la descripción de YouTube** pon:
   `https://velz.io/recursos/plantilla-presupuesto?utm_source=youtube&utm_medium=video&utm_content=ID_DEL_VIDEO`

### Prompts dentro del email (opcional)

Si el recurso lleva prompts para copiar, añádelos en `netlify/lib/resource-prompts.js` con el mismo `slug`. Salen en el email, debajo del botón de descarga. Lo que tenga que rellenar cada persona va entre `[CORCHETES]`. Hace falta un deploy.

## Ver quién ha pedido qué

```sql
select r.slug, q.name, q.email, q.marketing_consent, q.utm_content, q.delivery_status, q.newsletter_status, q.created_at
from content_resource_requests q join content_resources r on r.id = q.resource_id
order by q.created_at desc;
```

Si `delivery_status = 'failed'`, el motivo está en `delivery_error`, y en `newsletter_error` si falló el alta en la newsletter.

## Configuración (una sola vez)

Variables de entorno en Netlify (ver `.env.example`):

| Variable | De dónde sale |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Ya existen para la función de lead magnets. Tiene que ser la service role key: la anon key no puede leer estas tablas. |
| `RESEND_API_KEY` | resend.com → API Keys, con permiso «Full access» (envía emails y crea contactos). Dominio `velz.io` ya verificado en región UE. |
| `RESOURCES_FROM_EMAIL` | Opcional. Por defecto `velz <recursos@velz.io>`. |
| `RESEND_NEWSLETTER_SEGMENT_ID` | Opcional. Resend → Audience → Segments, si quieres separar a los suscriptores en un segmento. |

En local, `npm run dev` no ejecuta las funciones de Netlify. Para probar el flujo completo, usa `netlify dev` con estas variables o una preview de Netlify.
