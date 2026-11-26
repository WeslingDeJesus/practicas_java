<#
.SYNOPSIS
  Inicia SIGE: los 5 microservicios, el API Gateway y el frontend, cada uno en su ventana.

.DESCRIPTION
  Requiere MySQL en el puerto 3306 (enciende WAMP antes). La primera vez compila el backend
  (o usa -Compilar para recompilar) e instala las dependencias del frontend.
  Para activar el asistente con Claude define antes la variable ANTHROPIC_API_KEY.

.EXAMPLE
  .\iniciar.ps1
  .\iniciar.ps1 -Compilar
  .\iniciar.ps1 -SinFrontend
#>
param([switch]$Compilar, [switch]$SinFrontend)

$ErrorActionPreference = 'Stop'
$raiz = $PSScriptRoot
$backend = Join-Path $raiz 'backend'
$frontend = Join-Path $raiz 'frontend'

function Test-Puerto([int]$puerto) {
    try {
        $c = New-Object System.Net.Sockets.TcpClient
        $c.Connect('127.0.0.1', $puerto)
        $c.Close()
        return $true
    } catch { return $false }
}

function Wait-Puerto([int]$puerto, [string]$nombre, [int]$segundos = 90) {
    Write-Host "  Esperando a $nombre (puerto $puerto)..." -NoNewline
    for ($i = 0; $i -lt $segundos; $i++) {
        if (Test-Puerto $puerto) { Write-Host ' listo' -ForegroundColor Green; return }
        Start-Sleep -Seconds 1
    }
    Write-Host ' no respondió (revisa su ventana)' -ForegroundColor Yellow
}

function Start-Ventana([string]$titulo, [string]$comando, [string]$carpeta) {
    Start-Process powershell -WorkingDirectory $carpeta -ArgumentList '-NoExit', '-Command',
        "`$host.UI.RawUI.WindowTitle = '$titulo'; $comando"
}

function Start-Servicio([string]$modulo, [int]$puerto) {
    if (Test-Puerto $puerto) { Write-Host "  $modulo ya está en marcha (puerto $puerto)" -ForegroundColor DarkGray; return }
    $jar = Join-Path $backend "$modulo\target\$modulo-1.0.0.jar"
    # SerialGC: menos memoria que G1 con heaps pequeños. TieredStopAtLevel=1: arranque más rápido (solo compilador C1),
    # a cambio de algo menos de rendimiento sostenido, que en desarrollo no se nota.
    Start-Ventana "SIGE - $modulo ($puerto)" "java -Xms32m -Xmx256m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -jar '$jar'" $backend
    Write-Host "  $modulo -> http://localhost:$puerto"
}

Write-Host "`nSIGE · Sistema Integral de Gestión Estudiantil`n" -ForegroundColor Cyan

# 1. MySQL (WAMP)
if (-not (Test-Puerto 3306)) {
    Write-Host 'MySQL no responde en el puerto 3306. Enciende WAMP (icono en verde) y vuelve a ejecutar este script.' -ForegroundColor Red
    exit 1
}
Write-Host 'MySQL en el puerto 3306: OK' -ForegroundColor Green

# 2. Compilación del backend
$jars = Get-ChildItem -Path $backend -Filter '*-1.0.0.jar' -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.DirectoryName -like '*\target' }
if ($Compilar -or $jars.Count -lt 7) {
    Write-Host 'Compilando el backend (la primera vez descarga dependencias y tarda unos minutos)...' -ForegroundColor Cyan
    Push-Location $backend
    try { & .\mvnw.cmd -q -DskipTests install; if ($LASTEXITCODE -ne 0) { throw 'La compilación falló' } } finally { Pop-Location }
}

# 3. Microservicios y al final el gateway
if ($env:SIGE_IA_BASEURL) {
    # Modelo local (Ollama u otro servidor compatible con la API de Anthropic)
    $modelo = if ($env:SIGE_IA_MODELO) { $env:SIGE_IA_MODELO } else { 'claude-opus-5-5' }
    $urlModelo = $env:SIGE_IA_BASEURL.TrimEnd('/')
    Write-Host "Asistente con el modelo $modelo en $urlModelo" -ForegroundColor Green
    try {
        $null = Invoke-RestMethod "$urlModelo/api/version" -TimeoutSec 3
        # Se carga el modelo en la GPU ANTES de los servicios Java: con 8 GB de RAM, si se carga después
        # Windows puede negar la memoria de video. keep_alive -1 lo deja cargado hasta detener.ps1.
        Write-Host '  Cargando el modelo en la GPU (hasta un minuto)...' -NoNewline
        $cuerpo = @{ model = $modelo; keep_alive = -1; stream = $false } | ConvertTo-Json
        $null = Invoke-RestMethod "$urlModelo/api/generate" -Method Post -ContentType 'application/json' -Body $cuerpo -TimeoutSec 240
        Write-Host ' listo' -ForegroundColor Green
    } catch {
        Write-Host ''
        Write-Host '  No se pudo cargar el modelo (¿Ollama abierto? ¿memoria de video ocupada?): el asistente usará el modo básico' -ForegroundColor Yellow
    }
}
elseif ($env:SIGE_IA_APIKEY -or $env:ANTHROPIC_API_KEY) { Write-Host 'API key definida: el asistente usará Claude' -ForegroundColor Green }
else { Write-Host 'Sin API key ni modelo local: el asistente funcionará en modo básico' -ForegroundColor Yellow }

Write-Host "`nIniciando servicios:"
Start-Servicio 'servicio-auth' 9001
Start-Servicio 'servicio-academico' 9002
Start-Servicio 'servicio-campus' 9003
Start-Servicio 'servicio-comunicaciones' 9004
Start-Servicio 'servicio-asistente' 9005
Start-Servicio 'api-gateway' 9000
foreach ($p in 9001, 9002, 9003, 9004, 9005, 9000) { Wait-Puerto $p "puerto $p" 120 }

# 4. Frontend
if (-not $SinFrontend) {
    if (-not (Test-Path (Join-Path $frontend 'node_modules'))) {
        Write-Host 'Instalando dependencias del frontend...' -ForegroundColor Cyan
        Push-Location $frontend
        try { npm install --no-audit --no-fund } finally { Pop-Location }
    }
    Start-Ventana 'SIGE - frontend' 'npm run dev' $frontend
}

Write-Host "`nListo." -ForegroundColor Green
Write-Host '  Portal:       http://localhost:5173  (usuarios demo con contraseña demo1234)'
Write-Host '  API Gateway:  http://localhost:9000/api'
Write-Host "Para detener todo: .\detener.ps1`n"
