-- Enlace privado de cada recibo: 122 bits al azar, no se puede adivinar. No usa el número, que es correlativo.
ALTER TABLE recibos ADD COLUMN enlace uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE;

-- El mensaje de WhatsApp ya personalizado suma el renglón del enlace; después se puede mover o borrar.
UPDATE configuracion
SET recibo = jsonb_set(recibo, '{whatsapp}', to_jsonb((recibo ->> 'whatsapp') || E'\n\nDescargue su recibo aquí: {enlace}'))
WHERE recibo ->> 'whatsapp' NOT LIKE '%{enlace}%';
