# Gestión de departamentos

Next.js (React + Node.js) y PostgreSQL.

## Primera vez

```powershell
npm install
.\configurar-bd.ps1    # datos de conexión, crea el archivo .env
.\migrar.ps1           # crea la base y las tablas
.\crear-usuario.ps1    # tu usuario (repetirlo cambia la clave olvidada)
npm run dev            # http://localhost:3000
```

Para la base de Neon, los scripts aceptan `-Entorno produccion`.

## Cambios en la base

Agregar un archivo nuevo en `db/migraciones` (`002_algo.sql`) y ejecutar `.\migrar.ps1`.
No editar una migración ya aplicada: no se vuelve a ejecutar.

## Copia de seguridad

```powershell
.\respaldar.ps1       # guarda todos los datos en la carpeta respaldos
```

Para recuperarla en una base **vacía** (nunca sobre la que está en uso):

```powershell
& "C:\Program Files\PostgreSQL\17\bin\createdb.exe" -U postgres gestion_recuperada
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -U postgres --no-owner -d gestion_recuperada respaldos\ARCHIVO.dump
```

## Pruebas

`npm test` compila y prueba ingreso, cobros y garantía en una base temporal, que borra al terminar.
