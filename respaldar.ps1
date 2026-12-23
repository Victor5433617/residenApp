# Copia de seguridad de los datos. Uso: .\respaldar.ps1 [-Entorno produccion]
param([ValidateSet('local', 'produccion')][string]$Entorno = 'local')
Push-Location $PSScriptRoot
try {
    . .\scripts\comun.ps1
    $archivo = Get-ArchivoEntorno $Entorno
    Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
    node --env-file=$archivo scripts/respaldar.mjs $Entorno
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
