function Read-Secreto([string]$Mensaje) {
    $seguro = Read-Host $Mensaje -AsSecureString
    return (New-Object System.Net.NetworkCredential('', $seguro)).Password
}

function Get-ArchivoEntorno([string]$Entorno) {
    $archivo = if ($Entorno -eq 'produccion') { '.env.produccion' } else { '.env' }
    if (-not (Test-Path $archivo)) {
        Write-Host "Falta $archivo. Ejecuta primero: .\configurar-bd.ps1 -Entorno $Entorno" -ForegroundColor Red
        exit 1
    }
    return $archivo
}

function Confirm-Produccion([string]$Entorno) {
    if ($Entorno -ne 'produccion') { return }
    Write-Host 'Vas a modificar la base de datos de PRODUCCION.' -ForegroundColor Yellow
    if ((Read-Host 'Escribi SI para continuar') -ne 'SI') {
        Write-Host 'Cancelado, no se cambio nada.'
        exit 1
    }
}
