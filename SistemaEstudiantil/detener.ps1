<#
.SYNOPSIS
  Detiene los procesos Java de SIGE (puertos 9000-9005, y 8761 por si queda un Eureka de la versión anterior)
  y, si el asistente usa un modelo local,
  lo descarga de la GPU. El frontend se cierra con su ventana.
#>
$puertos = 8761, 9000, 9001, 9002, 9003, 9004, 9005
$conexiones = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $puertos -contains $_.LocalPort }
if (-not $conexiones) { Write-Host 'No hay servicios de SIGE en marcha.' }
foreach ($c in $conexiones) {
    $proceso = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
    if ($proceso -and $proceso.ProcessName -eq 'java') {
        Stop-Process -Id $proceso.Id -Force -Confirm:$false
        Write-Host "Detenido el servicio del puerto $($c.LocalPort) (proceso $($proceso.Id))"
    }
}

# Libera la memoria de video del modelo local (Ollama), que iniciar.ps1 dejó cargado
$url = [Environment]::GetEnvironmentVariable('SIGE_IA_BASEURL', 'User')
$modelo = [Environment]::GetEnvironmentVariable('SIGE_IA_MODELO', 'User')
if ($url -and $modelo) {
    try {
        $cuerpo = @{ model = $modelo; keep_alive = 0 } | ConvertTo-Json
        $null = Invoke-RestMethod "$($url.TrimEnd('/'))/api/generate" -Method Post -ContentType 'application/json' -Body $cuerpo -TimeoutSec 30
        Write-Host "Modelo $modelo descargado de la GPU"
    } catch { }
}
