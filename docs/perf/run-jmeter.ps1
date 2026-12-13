[CmdletBinding()]
param(
    [ValidateSet('smoke', 'baseline', 'coverage', 'stage', 'soak', 'staircase')]
    [string]$Phase = 'smoke',

    [string[]]$Stages = @('50', '100', '200', '500', '1000'),

    [int]$Threads = 0,
    [int]$AdminThreads = 0,
    [int]$Loops = 0,
    [int]$Ramp = 0,
    [int]$Duration = 0,
    [int]$WarmupRamp = 10,
    [int]$HeapMb = 4096,

    [string]$JmeterHome = 'C:\Users\admin\Application\apache-jmeter-5.5\apache-jmeter-5.5',
    [string]$JavaHome = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot'
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$jmx = Join-Path $root 'docs\perf\jmeter\crowdfunding-readonly.jmx'
$results = Join-Path $root 'docs\perf\results'
$stress = Join-Path $results 'stress'
$sessions = Join-Path $results 'sessions'
$jmeter = Join-Path $JmeterHome 'bin\jmeter.bat'

if (-not (Test-Path -LiteralPath $jmeter)) {
    throw "JMeter not found: $jmeter  (pass -JmeterHome <dir>)"
}
if (-not (Test-Path -LiteralPath $jmx)) {
    throw "JMX not found: $jmx"
}
if (-not (Test-Path -LiteralPath $JavaHome)) {
    throw "JAVA_HOME not found: $JavaHome  (pass -JavaHome <dir>)"
}

New-Item -ItemType Directory -Force -Path $results, $stress | Out-Null
$env:JAVA_HOME = $JavaHome
$env:HEAP = "-Xms512m -Xmx${HeapMb}m"

function Invoke-Plan {
    param(
        [int]$UserThreads,
        [int]$AdminUserThreads,
        [int]$LoopCount,
        [int]$RampSeconds,
        [int]$DurationSeconds,
        [string]$JtlPath,
        [string]$HtmlPath
    )

    Remove-Item -LiteralPath $sessions -Recurse -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $JtlPath -Force -ErrorAction SilentlyContinue
    if ($HtmlPath) {
        Remove-Item -LiteralPath $HtmlPath -Recurse -Force -ErrorAction SilentlyContinue
        $htmlParent = Split-Path -Parent $HtmlPath
        New-Item -ItemType Directory -Force -Path $htmlParent | Out-Null
    }

    $jmeterArgs = @(
        '-n', '-t', $jmx,
        "-Jthreads=$UserThreads",
        "-JadminThreads=$AdminUserThreads",
        "-Jramp=$RampSeconds",
        "-JwarmupRamp=$WarmupRamp",
        "-JsessionDir=$sessions",
        '-l', $JtlPath
    )
    if ($DurationSeconds -gt 0) {
        $jmeterArgs += "-Jduration=$DurationSeconds"
        $jmeterArgs += '-Jloops=-1'
    } else {
        $jmeterArgs += "-Jloops=$LoopCount"
    }
    if ($HtmlPath) {
        $jmeterArgs += @('-e', '-o', $HtmlPath)
    }

    Write-Host ("[jmeter] threads={0} admin={1} ramp={2}s duration={3}s loops={4}" -f `
        $UserThreads, $AdminUserThreads, $RampSeconds, $DurationSeconds,
        $(if ($DurationSeconds -gt 0) { 'infinite' } else { $LoopCount }))
    Write-Host ("[jmeter] jtl={0}" -f $JtlPath)
    if ($HtmlPath) { Write-Host ("[jmeter] html={0}" -f $HtmlPath) }

    & $jmeter @jmeterArgs
    if ($LASTEXITCODE -ne 0) {
        throw "JMeter exited with code $LASTEXITCODE"
    }

    if ($DurationSeconds -eq 0) {
        $failed = @(Select-String -Path $JtlPath -Pattern ',false,' -SimpleMatch).Count
        Write-Host ("[jmeter] failed samples={0}" -f $failed)
        if ($failed -gt 0) {
            throw "JMeter has $failed failed samples; inspect $JtlPath"
        }
    }
}

$durationValue = if ($Duration -gt 0) { $Duration } else { 300 }

switch ($Phase) {
    'smoke' {
        Invoke-Plan -UserThreads 2 -AdminUserThreads 1 -LoopCount 1 -RampSeconds 1 `
            -DurationSeconds 0 -JtlPath (Join-Path $results 'jmeter-smoke.jtl')
    }
    'baseline' {
        Invoke-Plan -UserThreads 20 -AdminUserThreads 1 -LoopCount 5 -RampSeconds 5 `
            -DurationSeconds 0 -JtlPath (Join-Path $results 'jmeter-baseline.jtl')
    }
    'coverage' {
        Invoke-Plan -UserThreads 20 -AdminUserThreads 1 -LoopCount 10 -RampSeconds 10 `
            -DurationSeconds 0 -JtlPath (Join-Path $results 'jmeter-coverage.jtl') `
            -HtmlPath (Join-Path $results 'jmeter-coverage-html')
    }
    'stage' {
        $threadCount = if ($Threads -gt 0) { $Threads } else { 100 }
        $adminCount = if ($AdminThreads -gt 0) { $AdminThreads } else { 1 }
        $rampValue = if ($Ramp -gt 0) { $Ramp } else { 60 }
        Invoke-Plan -UserThreads $threadCount -AdminUserThreads $adminCount `
            -LoopCount 0 -RampSeconds $rampValue -DurationSeconds $durationValue `
            -JtlPath (Join-Path $stress "stage-$threadCount.jtl") `
            -HtmlPath (Join-Path $stress "html-$threadCount")
    }
    'soak' {
        $threadCount = if ($Threads -gt 0) { $Threads } else { 500 }
        $soakDuration = if ($Duration -gt 0) { $Duration } else { 1800 }
        $rampValue = if ($Ramp -gt 0) { $Ramp } else { 60 }
        $soakDir = Join-Path $results 'soak'
        New-Item -ItemType Directory -Force -Path $soakDir | Out-Null
        Invoke-Plan -UserThreads $threadCount -AdminUserThreads 0 `
            -LoopCount 0 -RampSeconds $rampValue -DurationSeconds $soakDuration `
            -JtlPath (Join-Path $soakDir "split-user-$threadCount.jtl") `
            -HtmlPath (Join-Path $soakDir "html-split-user-$threadCount")
    }
    'staircase' {
        $stageList = @($Stages |
            ForEach-Object { $_.Split(',') } |
            ForEach-Object { $_.Trim() } |
            Where-Object { $_ } |
            ForEach-Object { [int]$_ })
        if ($stageList.Count -eq 0) { throw '-Stages contains no thread counts' }
        $rampValue = if ($Ramp -gt 0) { $Ramp } else { 60 }
        foreach ($threadCount in $stageList) {
            $adminCount = if ($AdminThreads -gt 0) { $AdminThreads } else { 1 }
            Invoke-Plan -UserThreads $threadCount -AdminUserThreads $adminCount `
                -LoopCount 0 -RampSeconds $rampValue -DurationSeconds $durationValue `
                -JtlPath (Join-Path $stress "stage-$threadCount.jtl") `
                -HtmlPath (Join-Path $stress "html-$threadCount")
        }
    }
}

Write-Host '[jmeter] done'
