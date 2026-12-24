-- En cuántos meses se paga la garantía. 1 = sin parcelar.
ALTER TABLE inquilinos ADD COLUMN garantia_cuotas integer NOT NULL DEFAULT 1 CHECK (garantia_cuotas BETWEEN 1 AND 36);
