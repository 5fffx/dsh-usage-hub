#         .-^-.
#     .-~'     '~-.
#   o'~-.._____..-~'
#  /|\  |_______|
#      ( (^)-(^) )
#       '._(o)_.' //
#     .----|||---//
#      \~~~'''~~~/
#       '--===--'
#
#       知食分子

param(
    [Parameter(Mandatory = $true)]
    [string]$SdkPath
)
$ErrorActionPreference = 'Stop'
$base = (Resolve-Path -LiteralPath $SdkPath).Path
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$output = Join-Path $PSScriptRoot 'bin'
$null = New-Item -ItemType Directory -Path $output -Force
$core = Join-Path $base 'lib\net462\Microsoft.Web.WebView2.Core.dll'
$forms = Join-Path $base 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'
$loader = Join-Path $base 'runtimes\win-x64\native\WebView2Loader.dll'
$license = Join-Path $base 'LICENSE.txt'
foreach ($item in @($core, $forms, $loader, $license)) {
    Copy-Item -LiteralPath $item -Destination $output
}
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$output\DshRecharge.exe" "/reference:$core" "/reference:$forms" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "$PSScriptRoot\Recharge.cs"
if ($LASTEXITCODE -ne 0) {
    throw 'WebView2 helper build failed'
}
