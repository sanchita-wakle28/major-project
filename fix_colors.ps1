$files = Get-ChildItem -Path "c:\Users\Admin\Downloads\PROJECTMAJOR\PROJECT\frontend\src" -Recurse -Include *.tsx,*.ts,*.css

foreach ($file in $files) {
    if ($file.Name -eq "index.css") { continue }
    
    $content = Get-Content $file.FullName -Raw
    
    # 1. Handle transparent HSL
    # This matches hsl(var(--foo) / 0.1) and replaces with color-mix
    # We use a script block for the replacement to calculate the percentage
    $content = [regex]::Replace($content, 'hsl\(var\(--([a-z-]+)\)\s*/\s*([0-9.]+)\)', {
        param($m)
        $varName = $m.Groups[1].Value
        $opacity = [double]$m.Groups[2].Value
        $transparentPercent = (1.0 - $opacity) * 100
        return "color-mix(in srgb, var(--$varName), transparent $transparentPercent%)"
    })
    
    # 2. Handle non-transparent HSL
    # This matches hsl(var(--foo)) and replaces with var(--foo)
    $content = [regex]::Replace($content, 'hsl\(var\(--([a-z-]+)\)\)', 'var(--$1)')
    
    Set-Content $file.FullName $content
}
