# Crea tu usuario o le cambia la clave. Uso: .\crear-usuario.ps1 [-Entorno produccion]
param([ValidateSet('local', 'produccion')][string]$Entorno = 'local')
Push-Location $PSScriptRoot
try {
    . .\scripts\comun.ps1
    $archivo = Get-ArchivoEntorno $Entorno
    Confirm-Produccion $Entorno
    $env:NUEVO_USUARIO = Read-Host 'Usuario para entrar al sistema'
    $env:NUEVO_NOMBRE = Read-Host 'Tu nombre'
    $env:NUEVA_CLAVE = Read-Secreto 'Clave (minimo 10 caracteres, no se muestra)'
    if ($env:NUEVA_CLAVE -cne (Read-Secreto 'Repeti la clave')) {
        Write-Host 'Las claves no coinciden.' -ForegroundColor Red
        exit 1
    }
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    node --env-file=$archivo scripts/crear-usuario.mjs
    exit $LASTEXITCODE
} finally {
    Remove-Item Env:NUEVO_*, Env:NUEVA_* -ErrorAction SilentlyContinue
    Pop-Location
}
