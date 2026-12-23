# Crea o actualiza las tablas. Uso: .\migrar.ps1 [-Entorno produccion]
param([ValidateSet('local', 'produccion')][string]$Entorno = 'local')
Push-Location $PSScriptRoot
try {
    . .\scripts\comun.ps1
    $archivo = Get-ArchivoEntorno $Entorno
    Confirm-Produccion $Entorno
    # Una DATABASE_URL ya definida en la terminal le ganaria al archivo.
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    node --env-file=$archivo scripts/migrar.mjs $Entorno
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
