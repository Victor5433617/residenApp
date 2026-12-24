-- Lo que marca el medidor cuando entra el inquilino. Vacío en los que se cargaron antes de este cambio.
ALTER TABLE inquilinos ADD COLUMN lectura_inicial bigint CHECK (lectura_inicial >= 0);
