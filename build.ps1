# Rebuilds index.html from template.html and species.json.
$dir = $PSScriptRoot
$json = (Get-Content "$dir\species.json" -Raw | ConvertFrom-Json | ConvertTo-Json -Depth 8 -Compress)
$template = Get-Content "$dir\template.html" -Raw
$html = $template.Replace('/*DATA*/null', $json)
[IO.File]::WriteAllText("$dir\index.html", $html, (New-Object Text.UTF8Encoding $false))
Write-Output "Built $dir\index.html ($($html.Length) characters)"
