# Rebuilds index.html from template.html plus the My fish, Extras, Breeding, My home, My tanks, About, tour and setup code, the data files and the theme.
$dir = $PSScriptRoot
function Read-Text($name) { Get-Content "$dir\$name" -Raw -Encoding UTF8 }
function Read-Json($name) { Read-Text $name | ConvertFrom-Json | ConvertTo-Json -Depth 8 -Compress }
$breedingJs = (Read-Text 'breeding.js').Replace('/*LIVEBEARERS*/null', (Read-Json 'breeders.json'))
$myFishJs = (Read-Text 'myfish.js').Replace('/*CARE*/null', (Read-Json 'care.json'))
$html = (Read-Text 'template.html').Replace('/*MYFISH_JS*/', $myFishJs + (Read-Text 'extras.js') + (Read-Text 'look.js')).Replace('/*DATA*/null', (Read-Json 'species.json')).Replace('/*THEME_CSS*/', (Read-Text 'theme.css') + (Read-Text 'look.css')).Replace('/*BREEDING_CSS*/', (Read-Text 'breeding.css')).Replace('/*BREEDING_JS*/', $breedingJs).Replace('/*HOME_JS*/', (Read-Text 'day.js') + (Read-Text 'home.js')).Replace('/*ABOUT_JS*/', (Read-Text 'about.js').Replace('/*REFERENCES*/{sections: []}', (Read-Json 'references.json')) + (Read-Text 'tour.js') + (Read-Text 'setup.js'))
[IO.File]::WriteAllText("$dir\index.html", $html, (New-Object Text.UTF8Encoding $false))
Write-Output "Built $dir\index.html ($($html.Length) characters)"
