-- Un recibo por pago (un mes o un pago de garantía), con el número dado al cobrar.
-- Los recibos por día ya emitidos quedan anotados, para que su número no se repita.
ALTER TABLE recibos
  ALTER COLUMN inquilino_id DROP NOT NULL,
  ALTER COLUMN fecha DROP NOT NULL,
  ADD COLUMN cobro_id integer UNIQUE REFERENCES cobros (id) ON DELETE CASCADE,
  ADD COLUMN garantia_pago_id integer UNIQUE REFERENCES garantia_pagos (id) ON DELETE CASCADE,
  ADD CONSTRAINT recibos_un_pago CHECK (num_nonnulls(cobro_id, garantia_pago_id, fecha) = 1);

-- Lo ya pagado recibe su número en el orden en que se pagó.
INSERT INTO recibos (cobro_id, garantia_pago_id)
SELECT cobro, garantia FROM (
  SELECT id AS cobro, NULL::integer AS garantia, pagado_en AS dia, 0 AS tipo, periodo, id FROM cobros WHERE pagado_en IS NOT NULL
  UNION ALL
  SELECT NULL, id, fecha, 1, NULL, id FROM garantia_pagos
) pagos
ORDER BY dia, tipo, periodo, id;
