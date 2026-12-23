# Gestión de departamentos

@AGENTS.md

Sistema web para administrar un edificio de departamentos. Lo usa una sola persona, el administrador; los inquilinos no entran.
Next.js (React + Node.js), PostgreSQL con `pg` y SQL directo. Uso y puesta en marcha: `README.md`.

## Registro de cambios (obligatorio)

Después de cada cambio en el sistema, anotarlo en `CAMBIOS.md`, arriba de todo, con la fecha: qué cambió, por qué, y si hay que ejecutar algo (por ejemplo `.\migrar.ps1`). No escribir contraseñas, direcciones de conexión ni datos de inquilinos.

## Reglas del negocio

- Un departamento tiene un solo inquilino vigente a la vez. Cada inquilino tiene su historial aparte.
- Total del mes = alquiler + (lectura actual - lectura anterior) x precio del kWh.
- El precio del kWh se cambia solo en Configuración; no se pide ni se muestra al cargar un mes. Cada mes guarda una copia del precio, así que cambiarlo no altera los meses ya cargados.
- El alquiler y la energía se pagan juntos y completos: el mes está pendiente o pagado, sin pagos parciales.
- Un mes salteado (sin cargar entre el primero cargado y el actual) se avisa como "Falta cargar". Si un mes no se cobra, se carga con alquiler 0.
- A quien ya se fue no se le cobra la garantía que faltaba.
- La garantía es lo único que acepta pagos parciales. Va separada del total del mes y, al completarse, dice "Garantía cancelada".
- Un mes pagado no se edita ni se borra: primero se vuelve a pendiente.
- Un departamento con historial no se borra, se desactiva.

## Reglas técnicas

- Los cambios en la base van en un archivo nuevo en `db/migraciones` (`002_algo.sql`) y se aplican con `migrar.ps1`. Nunca editar una migración ya aplicada.
- Los `.ps1` se escriben sin acentos: PowerShell 5.1 los lee mal.
- Toda página y acción privada empieza con `exigirUsuario()`. Las acciones están en `app/acciones.ts`.
- Los montos son enteros en guaraníes. Las fechas son texto `AAAA-MM-DD`, y "hoy" se calcula en hora de Paraguay con `hoy()`.
- Textos de pantalla en español, con voseo. Comprobar siempre también en tamaño celular.
- No probar contra la base real: usar una base temporal, pasando `DATABASE_URL` por variable de entorno.
- Verificar con `npm run typecheck` y `npm test` (compila y prueba en una base temporal que borra al terminar). Si cambia una regla de ingreso, cobros o garantía, actualizar `pruebas/sistema.test.mjs`.
