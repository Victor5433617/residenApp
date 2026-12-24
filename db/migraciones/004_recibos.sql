-- Diseño del recibo y datos de quien cobra. Lo que falta toma el valor de fábrica de lib/recibo.ts.
ALTER TABLE configuracion ADD COLUMN recibo jsonb NOT NULL DEFAULT '{}';

-- Un recibo por inquilino y día de pago: el número queda fijo aunque se descargue muchas veces.
CREATE TABLE recibos (
  numero       integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inquilino_id integer NOT NULL REFERENCES inquilinos (id) ON DELETE CASCADE,
  fecha        date NOT NULL,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (inquilino_id, fecha)
);
