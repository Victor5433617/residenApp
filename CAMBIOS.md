# Registro de cambios

Lo más nuevo va arriba.

## 2026-12-23

### Enviar cobro por WhatsApp
- Historial: los meses pendientes tienen el botón "Enviar cobro", que abre el chat con el detalle, el total y los datos para pagar. El recibo se sigue mandando después de marcar el mes como pagado.
- Configuración: el texto se edita junto al mensaje del recibo, cada uno con su vista previa. No hay que ejecutar nada.

### WhatsApp desde el celular
- Con el sistema publicado, el botón abre la aplicación de WhatsApp en el chat del inquilino, con el mensaje y el enlace al recibo, sin pasar por la página que ofrecía descargarla. Antes compartía el PDF y WhatsApp descartaba el texto. No hay que ejecutar nada.

### Editar departamentos a la vista
- Cada tarjeta de Departamentos tiene un lápiz, y la página del departamento un botón "Editar departamento". Antes el formulario estaba solo al final de esa página. No hay que ejecutar nada.

### Enlace al recibo en el mensaje de WhatsApp
**Hay que ejecutar `.\migrar.ps1`** (agrega un código privado a cada recibo y el renglón del enlace al mensaje guardado).
- El mensaje lleva un enlace que abre el PDF sin ingresar al sistema. Es al azar, muestra solo ese recibo y deja de funcionar si el mes vuelve a pendiente.
- Aparece solo cuando el sistema está publicado en internet. En la PC el PDF se sigue descargando para arrastrarlo al chat.

### Mensaje de WhatsApp más formal
- Nombra al inquilino, a quien cobra, el número de recibo, el detalle, el total, la fecha, el contacto y los datos para el próximo pago. Lo que no esté cargado no aparece.
- Configuración: campo "Datos para pagar" (alias o cuenta) y vista previa del mensaje. Reemplaza al mensaje anterior; no hay que ejecutar nada.

### Un recibo por cada pago
**Hay que ejecutar `.\migrar.ps1`** (cambia la tabla `recibos`).
- Antes se juntaba en un recibo todo lo pagado el mismo día. Ahora cada mes y cada pago de garantía tiene el suyo, con sus conceptos y sus botones en el Historial.
- El número se da al registrar el pago y va en aumento. Lo ya pagado se numera en el orden en que se pagó, a continuación de los recibos ya emitidos.
- El Historial muestra el número de cada recibo.

### La app se llama ResidenApp
- Reemplaza a "Gestión de departamentos" en el ingreso, el menú, la pestaña del navegador y la documentación. La base de datos conserva su nombre. No hay que ejecutar nada.
- Inicio: los montos de las tarjetas ya no se cortan en pantallas medianas.

### Formato nuevo del recibo
- Logo y datos de quien cobra a la izquierda; título, número y RUC sobre color a la derecha. Debajo: lugar, fecha y monto, "Recibimos de", monto en letras, "En concepto de", tabla con total, pie y firma. El color se elige en el editor. No hay que ejecutar nada más que la migración del recibo.
- Editor: se agregaron correo, actividad y "En concepto de" (reemplaza al texto largo). El logo conserva su forma original.

### Recibo en PDF y WhatsApp
**Hay que ejecutar `.\migrar.ps1`** (agrega la tabla `recibos` y el diseño en `configuracion`) y reiniciar el sistema, porque se agregó la librería `pdfkit`.
- Historial de pagos: botones WhatsApp y Descargar en lo que ya está pagado. En el celular se comparte el PDF; en la computadora se abre el chat con el mensaje y el PDF se descarga para adjuntarlo.
- El recibo junta todo lo pagado el mismo día: alquiler, energía y garantía.
- Configuración: editor del recibo con vista previa. Se cambian los datos de quien cobra, logo, color, textos, renglones y el mensaje.
- El número de recibo es correlativo y no cambia al volver a descargarlo.

### Primer pago: garantía más alquiler
No requiere `migrar.ps1`.
- En el primer mes de un inquilino la lectura actual viene igual a la del ingreso, así se cobra solo el alquiler. La energía consumida entra en el mes siguiente.
- El Historial de pagos muestra también los pagos de garantía, en renglones aparte del total del mes.

### Garantía en la pestaña General
No requiere `migrar.ps1`.
- Debajo de "Cargar un mes" aparece la garantía. Si todavía debe, se despliega para ver el plan y registrar un pago. Si no debe, se muestra el estado sin desplegar.
- La pestaña Garantía sigue, con el detalle de los pagos y la liquidación.

### Lectura del medidor al ingresar
**Hay que ejecutar `.\migrar.ps1`** (agrega `lectura_inicial` a los inquilinos).
- Al agregar un inquilino se pide la lectura del medidor de ese día. Queda como "Lectura anterior" de su primer mes, así solo paga lo que consumió.
- Si el departamento tuvo otro inquilino, viene puesta la última lectura cargada y se puede corregir.
- Se puede completar o corregir en "Editar datos"; no cambia los meses ya cargados.

### Separador de miles al escribir
No requiere `migrar.ps1`.
- Todos los campos de montos en guaraníes ponen los puntos de miles mientras se escribe. Las lecturas del medidor quedan sin puntos.

### Garantía parcelada
**Hay que ejecutar `.\migrar.ps1`** (agrega `garantia_cuotas` a los inquilinos).
- Al agregar o editar un inquilino se puede tildar "Parcelar" e indicar en cuántos meses (de 2 a 36). Muestra cuánto sería por mes.
- En la pestaña Garantía se ve el plan, y al registrar un pago ya viene puesto el monto del mes. Se puede cambiar.

### Diseño nuevo
No requiere `migrar.ps1`.
- Se adaptó todo el sistema al diseño que pasó el administrador: ingreso con la foto del edificio, menú con ondas, tarjetas con encabezado verde e íconos en los campos.
- Inicio: foto del edificio y tarjeta "Estado del edificio" (al día, con atrasos o falta cargar). El dibujo con las ventanas se quitó; el estado de cada departamento sigue en Departamentos.
- Campana con los avisos pendientes: meses que se deben, meses sin cargar y garantías incompletas.
- Tema claro y oscuro; se recuerda en cada navegador.
- Botón para ver la contraseña mientras se escribe, y "Limpiar" al cargar un mes.
- Las fotos están en `app/img`, sacadas de las imágenes de ejemplo.

### Guardar un departamento vuelve a la lista
No requiere `migrar.ps1`.
- Al guardar los datos de un departamento se pasa a la lista de departamentos. Al crear uno nuevo se sigue abriendo su página, para agregarle el inquilino.

### Ficha del inquilino en pestañas
No requiere `migrar.ps1`.
- La ficha estaba sobrecargada: ahora se divide en General (resumen, cargar un mes y salida), Historial de pagos y Garantía.
- Al cargar o editar un mes se pasa a Historial de pagos, para verlo y marcarlo como pagado.
- Se corrigió el espacio de más entre los campos de "Cargar un mes".

### Arreglos de la auditoría
No requiere `migrar.ps1`.
- Ingreso: los intentos ya bloqueados no suman, así una sola conexión no puede dejar afuera al dueño.
- Meses salteados: se avisa "Falta cargar" en Inicio, Departamentos y la ficha, y el formulario propone el mes que falta. Si un mes no se cobra, cargarlo con alquiler 0.
- Salida: ya no acepta fechas futuras.
- Garantía: a quien ya se fue no se le cobra lo que faltaba, tanto en Inicio como en la ficha.
- Cargar un mes: si el precio del kWh cambió desde que se abrió la página, avisa en lugar de guardar otro total.
- Pantalla de error: "Reintentar" vuelve a pedir los datos.
- Nuevo `respaldar.ps1`: copia de seguridad de los datos en `respaldos/` (no se sube a GitHub).
- Nuevo `npm test`: prueba ingreso, cobros y garantía en una base temporal.
- Se inició Git en la carpeta.

### Registro de cambios
- Se agregaron `CLAUDE.md` (reglas del proyecto) y este archivo.

### Diseño nuevo
No requiere `migrar.ps1`.
- Menú lateral con Inicio, Departamentos y Configuración. En el celular pasa arriba.
- Inicio: dibujo del edificio, total por cobrar, indicadores, quiénes están en deuda y gráfico de lo cobrado en los últimos 6 meses (según la fecha de pago, sin garantías).
- Departamentos: pantalla propia con cuadraditos de color según el estado, y filtros.
- Ficha del inquilino: "Cargar un mes" arriba del historial y con el total al costado; garantía en tramos; se sacó la columna de lecturas.
- El precio del kWh ya no aparece al cargar o editar un mes: sale siempre de Configuración.
- Historial apilado en el celular, para que "Marcar pagado" quede a la vista.
- Pantalla de ingreso con el mismo estilo.

### Primera versión
- Ingreso con usuario y contraseña cifrada, y bloqueo temporal por intentos fallidos.
- Departamentos: crear, editar, eliminar o desactivar.
- Inquilinos: datos, salida e historial propio.
- Cobros mensuales con lectura de energía, y precio del kWh configurable.
- Garantía con pagos parciales, y devolución o descuento cuando el inquilino se va.
- Scripts `configurar-bd.ps1`, `migrar.ps1` y `crear-usuario.ps1`, para la base local y la de producción.
