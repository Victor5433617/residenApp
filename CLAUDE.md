# ResidenApp

@AGENTS.md

Sistema web para administrar un edificio de departamentos. Lo usa una sola persona, el administrador; los inquilinos no entran (solo abren el PDF de su recibo con un enlace privado).
Next.js (React + Node.js), PostgreSQL con `pg` y SQL directo. Uso y puesta en marcha: `README.md`.

## Registro de cambios (obligatorio)

Después de cada cambio en el sistema, anotarlo en `CAMBIOS.md`, arriba de todo, con la fecha: qué cambió, por qué, y si hay que ejecutar algo (por ejemplo `.\migrar.ps1`). No escribir contraseñas, direcciones de conexión ni datos de inquilinos.

## Reglas del negocio

- Un departamento tiene un solo inquilino vigente a la vez. Cada inquilino tiene su historial aparte.
- Total del mes = alquiler + (lectura actual - lectura anterior) x precio del kWh.
- Al agregar un inquilino se anota la lectura del medidor de ese día (`lectura_inicial`): es la lectura anterior de su primer mes.
- Lo habitual es que al ingresar pague la garantía (o una cuota) y el alquiler del primer mes, sin energía: las dos lecturas iguales. La energía de ese mes entra en el siguiente.
- El precio del kWh se cambia solo en Configuración; no se pide ni se muestra al cargar un mes. Cada mes guarda una copia del precio, así que cambiarlo no altera los meses ya cargados.
- El alquiler y la energía se pagan juntos y completos: el mes está pendiente o pagado, sin pagos parciales.
- Un mes salteado (sin cargar entre el primero cargado y el actual) se avisa como "Falta cargar". Si un mes no se cobra, se carga con alquiler 0.
- A quien ya se fue no se le cobra la garantía que faltaba.
- La garantía es lo único que acepta pagos parciales. Va separada del total del mes y, al completarse, dice "Garantía cancelada". Se puede parcelar en 2 a 36 meses: es una guía que propone el monto de cada pago, no obliga a pagar esa cifra.
- Cada pago tiene su propio recibo: uno por mes pagado y uno por pago de garantía, aunque sean del mismo día. El número se da al registrar el pago, va en aumento para todo el edificio y no cambia (tampoco si el mes vuelve a pendiente y se paga de nuevo). Es un comprobante interno, no una factura.
- Un mes pendiente se cobra con "Enviar cobro": un mensaje de WhatsApp sin PDF ni número. El recibo se manda solo después de marcarlo pagado.
- Un mes pagado no se edita ni se borra: primero se vuelve a pendiente.
- Un departamento con historial no se borra, se desactiva.

## Reglas técnicas

- Los cambios en la base van en un archivo nuevo en `db/migraciones` (`002_algo.sql`) y se aplican con `migrar.ps1`. Nunca editar una migración ya aplicada.
- Los `.ps1` se escriben sin acentos: PowerShell 5.1 los lee mal.
- Toda página y acción privada empieza con `exigirUsuario()`. La única pública, aparte del ingreso, es `/r/[enlace]` (un recibo en PDF); no agregarle más datos. Las acciones están en `app/acciones.ts`.
- El recibo se dibuja en un solo lugar, `lib/recibo.ts`: de ahí salen el PDF y la vista previa del editor. Si se agrega un tipo de pieza, dibujarlo en `lib/recibo-pdf.ts` y en `components/EditorRecibo.tsx`.
- Los montos son enteros en guaraníes. Las fechas son texto `AAAA-MM-DD`, y "hoy" se calcula en hora de Paraguay con `hoy()`.
- Textos de pantalla en español, con voseo. Comprobar siempre también en tamaño celular.
- No probar contra la base real: usar una base temporal, pasando `DATABASE_URL` por variable de entorno.
- Verificar con `npm run typecheck` y `npm test` (compila y prueba en una base temporal que borra al terminar). Si cambia una regla de ingreso, cobros o garantía, actualizar `pruebas/sistema.test.mjs`.
