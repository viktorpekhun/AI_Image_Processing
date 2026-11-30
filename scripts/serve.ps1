# Serves the built application (dist/) on http://localhost:<port>/ using only Windows PowerShell.
# No Node.js or other tools are needed. Stop with Ctrl+C or by closing the window.
param(
  [int]$Port = 4173,
  [string]$Root = (Join-Path $PSScriptRoot '..\dist'),
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path $Root).Path
if (-not (Test-Path (Join-Path $Root 'index.html'))) { throw "index.html not found in $Root. Build the app first (npm run build)." }

# Module workers and scripts must be served with a JavaScript MIME type.
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'
  '.ico' = 'image/x-icon'; '.woff2' = 'font/woff2'; '.map' = 'application/json'
}

$listener = [System.Net.HttpListener]::new()
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
try { $listener.Start() } catch { throw "Port $Port is busy or unavailable. Close the other program or run: run.bat --port 4174" }

Write-Host "Heart Rhythm Classifier is running at $prefix"
Write-Host 'Press Ctrl+C or close this window to stop.'
if (-not $NoBrowser) { Start-Process $prefix }

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $res = $ctx.Response
    try {
      $path = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ($path -eq '') { $path = 'index.html' }
      $file = [System.IO.Path]::GetFullPath((Join-Path $Root $path))
      # Never serve anything outside dist/.
      if (-not $file.StartsWith($Root, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) {
        $res.StatusCode = 404
      } else {
        $bytes = [System.IO.File]::ReadAllBytes($file)
        $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
        $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    } catch {
      $res.StatusCode = 500
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Stop()
}
