CREATE TABLE usuarios (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario       text NOT NULL UNIQUE CHECK (usuario = lower(usuario)),
  nombre        text NOT NULL,
  password_hash text NOT NULL,
  creado_en     timestamptz NOT NULL DEFAULT now()
);

-- Se guarda el hash del token, nunca el token: leer esta tabla no alcanza para entrar.
CREATE TABLE sesiones (
  token_hash text PRIMARY KEY,
  usuario_id integer NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  expira_en  timestamptz NOT NULL
);

CREATE TABLE intentos_login (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario   text NOT NULL,
  ip        text NOT NULL,
  creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX intentos_login_fecha ON intentos_login (creado_en);

CREATE TABLE configuracion (
  id             integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  precio_kwh     bigint NOT NULL CHECK (precio_kwh > 0),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);
INSERT INTO configuracion (precio_kwh) VALUES (650);

CREATE TABLE departamentos (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  numero      text NOT NULL,
  descripcion text NOT NULL DEFAULT '',
  activo      boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX departamentos_numero_unico ON departamentos (lower(numero));

CREATE TABLE inquilinos (
  id                   integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  departamento_id      integer NOT NULL REFERENCES departamentos (id),
  nombre               text NOT NULL,
  cedula               text NOT NULL DEFAULT '',
  telefono             text NOT NULL,
  mensualidad          bigint NOT NULL CHECK (mensualidad > 0),
  fecha_ingreso        date NOT NULL,
  fecha_salida         date CHECK (fecha_salida >= fecha_ingreso),
  garantia_total       bigint NOT NULL DEFAULT 0 CHECK (garantia_total >= 0),
  garantia_devuelto    bigint CHECK (garantia_devuelto >= 0),
  garantia_descontado  bigint CHECK (garantia_descontado >= 0),
  garantia_motivo      text NOT NULL DEFAULT '',
  garantia_liquidada_en date,
  CHECK ((garantia_liquidada_en IS NULL) = (garantia_devuelto IS NULL)),
  CHECK ((garantia_liquidada_en IS NULL) = (garantia_descontado IS NULL)),
  CHECK (garantia_liquidada_en IS NULL OR fecha_salida IS NOT NULL)
);
-- Un departamento tiene un solo inquilino vigente a la vez.
CREATE UNIQUE INDEX inquilinos_un_vigente ON inquilinos (departamento_id) WHERE fecha_salida IS NULL;

CREATE TABLE garantia_pagos (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inquilino_id integer NOT NULL REFERENCES inquilinos (id),
  fecha        date NOT NULL,
  monto        bigint NOT NULL CHECK (monto > 0),
  nota         text NOT NULL DEFAULT ''
);
CREATE INDEX garantia_pagos_inquilino ON garantia_pagos (inquilino_id);

-- El precio del kWh y el alquiler se copian en cada mes para que el historial no cambie.
CREATE TABLE cobros (
  id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  inquilino_id     integer NOT NULL REFERENCES inquilinos (id),
  periodo          date NOT NULL CHECK (extract(day FROM periodo) = 1),
  alquiler         bigint NOT NULL CHECK (alquiler >= 0),
  lectura_anterior bigint NOT NULL CHECK (lectura_anterior >= 0),
  lectura_actual   bigint NOT NULL,
  precio_kwh       bigint NOT NULL CHECK (precio_kwh > 0),
  consumo          bigint GENERATED ALWAYS AS (lectura_actual - lectura_anterior) STORED,
  energia          bigint GENERATED ALWAYS AS ((lectura_actual - lectura_anterior) * precio_kwh) STORED,
  total            bigint GENERATED ALWAYS AS (alquiler + (lectura_actual - lectura_anterior) * precio_kwh) STORED,
  pagado_en        date,
  nota             text NOT NULL DEFAULT '',
  CHECK (lectura_actual >= lectura_anterior),
  CONSTRAINT cobros_un_periodo UNIQUE (inquilino_id, periodo)
);
