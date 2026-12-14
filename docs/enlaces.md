# Enlaces fijos para YouTube

Enlaces de velz.io que se ponen en las descripciones de los vídeos y cuyo destino se puede cambiar en cualquier momento sin tocar los vídeos ni desplegar.

| Enlace | Destino actual |
|---|---|
| `velz.io/llamada` | Agenda de 15 min en Cal.com |
| `velz.io/ir/<slug>` | Cualquier otro enlace que añadas |

## Cambiar el destino

En Supabase (proyecto velz-outreach), tabla `short_links`, edita `target_url` de la fila. Se aplica al instante en todos los vídeos.

```sql
update short_links set target_url = 'https://nueva-herramienta.com/miguel' where slug = 'llamada';
```

- `active = false` desactiva un enlace: lleva al formulario de contacto (`llamada`) o a la portada (el resto).
- Si Supabase no responde, `llamada` también lleva al formulario de contacto.
- La función responde con 302 (nunca 301), así los navegadores no se quedan con el destino antiguo.

## Añadir un enlace nuevo

```sql
insert into short_links (slug, target_url, notes) values ('curso', 'https://…', 'Para qué es');
```

Queda disponible en `velz.io/ir/curso`.

## Saber qué vídeo trae cada clic

Los parámetros de la URL se pasan al destino (Cal.com los guarda con la reserva) y cada visita queda en `short_link_clicks`, sin IP ni datos personales:

```sql
select utm_content as video, count(*) from short_link_clicks
where slug = 'llamada' group by 1 order by 2 desc;
```

Enlace para la descripción: `https://velz.io/llamada?utm_source=youtube&utm_medium=video&utm_content=ID_DEL_VIDEO`
