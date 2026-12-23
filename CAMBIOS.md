# Registro de cambios

Lo más nuevo va arriba.

## 2026-12-23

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
