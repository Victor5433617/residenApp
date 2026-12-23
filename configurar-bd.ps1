# Guarda los datos de conexion. Uso: .\configurar-bd.ps1 [-Entorno produccion]
param([ValidateSet('local', 'produccion')][string]$Entorno = 'local')
Push-Location $PSScriptRoot
try {
    . .\scripts\comun.ps1
    if ($Entorno -eq 'produccion') {
        $env:CFG_URL = Read-Secreto 'Pega la direccion de conexion de Neon'
    } else {
        Write-Host 'Enter acepta el valor entre corchetes.'
        $servidor = Read-Host 'Servidor [localhost]'
        $puerto = Read-Host 'Puerto [5432]'
        $usuario = Read-Host 'Usuario de Postgres [postgres]'
        $base = Read-Host 'Nombre de la base [gestion_departamentos]'
        $env:CFG_HOST = if ($servidor) { $servidor } else { 'localhost' }
        $env:CFG_PUERTO = if ($puerto) { $puerto } else { '5432' }
        $env:CFG_USUARIO = if ($usuario) { $usuario } else { 'postgres' }
        $env:CFG_BASE = if ($base) { $base } else { 'gestion_departamentos' }
        $env:CFG_CLAVE = Read-Secreto 'Clave de Postgres (no se muestra)'
    }
    node scripts/configurar.mjs $Entorno
    exit $LASTEXITCODE
} finally {
    Remove-Item Env:CFG_* -ErrorAction SilentlyContinue
    Pop-Location
}
