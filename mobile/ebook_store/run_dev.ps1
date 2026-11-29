param(
  [switch]$PhysicalDevice,
  [string]$ApiHost = "192.168.1.100",
  [string]$DeviceId = ""
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path ".env.dart.json")) {
  Write-Error "File .env.dart.json belum ada. Salin dari .env.example.json lalu isi SUPABASE_URL dan SUPABASE_ANON_KEY."
  exit 1
}

$argsList = @("run", "--dart-define-from-file=.env.dart.json")

if ($PhysicalDevice) {
  $argsList += "--dart-define=USE_PHYSICAL_DEVICE=true"
  $argsList += "--dart-define=API_HOST=$ApiHost"
}

if ($DeviceId -ne "") {
  $argsList += "-d"
  $argsList += $DeviceId
}

flutter @argsList
