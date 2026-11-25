[CmdletBinding()]
param(
    [ValidateNotNullOrEmpty()]
    [string]$Query = '如何减少信息茧房',
    [ValidateRange(1, 10)]
    [int]$Count = 3,
    [switch]$IncludeCollections,
    [string]$OwnContentUrl
)

$ErrorActionPreference = 'Stop'
if ($OwnContentUrl -and $OwnContentUrl -cnotmatch '^https://(www\.zhihu\.com/(answer/[0-9]+|question/[0-9]+/answer/[0-9]+|pin/[0-9]+|zvideo/[0-9]+)|zhuanlan\.zhihu\.com/p/[0-9]+)$') {
    Write-Error 'Use an HTTPS Zhihu link to your own answer, article, pin, or video, without query parameters.'
}

function Read-LocalSetting([string]$Name) {
    $value = [Environment]::GetEnvironmentVariable($Name)
    if (-not [string]::IsNullOrWhiteSpace($value)) { return $value.Trim() }

    $path = Join-Path (Split-Path -Parent $PSScriptRoot) '.env'
    if (Test-Path -LiteralPath $path) {
        foreach ($line in Get-Content -LiteralPath $path) {
            if ($line -cmatch ('^\s*' + [regex]::Escape($Name) + '\s*=(.*)$')) {
                return $Matches[1].Trim()
            }
        }
    }
}

$secret = Read-LocalSetting 'ZHIHU_ACCESS_SECRET'
if ([string]::IsNullOrWhiteSpace($secret) -or $secret -match '\s') {
    Write-Error 'Set ZHIHU_ACCESS_SECRET in the project .env or process environment.'
}

function Get-FieldCounts($Items, [string[]]$Fields) {
    $counts = [ordered]@{}
    foreach ($field in $Fields) {
        $counts[$field] = @($Items | Where-Object {
            $_ -is [System.Collections.IDictionary] -and
                $_.Contains($field) -and
                $null -ne $_[$field] -and
                ($_[$field] -isnot [string] -or -not [string]::IsNullOrWhiteSpace($_[$field]))
        }).Count
    }
    return $counts
}

function Invoke-ZhihuProbe([string]$Name, [string]$Path, [hashtable]$Payload) {
    $report = [ordered]@{ api = $Name; result = 'failed'; http = $null }
    $request = @{
        Uri = 'https://developer.zhihu.com' + $Path
        Headers = @{
            Authorization = "Bearer $secret"
            'X-Request-Timestamp' = [string][DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
        }
        ContentType = 'application/json'
        MaximumRedirection = 0
        TimeoutSec = 60
        SkipHttpErrorCheck = $true
    }
    if ($Payload) {
        $request.Method = 'POST'
        $request.Body = ConvertTo-Json -InputObject $Payload -Depth 6 -Compress
    }
    try {
        $response = Invoke-WebRequest @request
        $report.http = [int]$response.StatusCode
    } catch {
        $report.result = 'transport_error'
        return $report
    }
    try {
        $data = ConvertFrom-Json -InputObject $response.Content -AsHashtable
    } catch {
        $report.result = 'non_json_response'
        return $report
    }
    if ($data -isnot [System.Collections.IDictionary]) {
        $report.result = 'unexpected_response'
        return $report
    }
    if ($data.Code -is [ValueType]) { $report.businessCode = $data.Code }
    if ($report.http -lt 200 -or $report.http -ge 300) { return $report }

    if ($Name -eq 'zhida_openai') {
        $report.answerPresent = $data.choices -is [array] -and $data.choices.Count -gt 0 -and
            -not [string]::IsNullOrWhiteSpace($data.choices[0].message.content)
        if ($report.answerPresent) { $report.result = 'ok' }
        return $report
    }
    if ($null -eq $data.Code -or $data.Code -ne 0) { return $report }
    if ($data.Data -isnot [System.Collections.IDictionary]) {
        $report.result = 'unexpected_response'
        return $report
    }
    if ($Name -eq 'content_detail') {
        $report.nonEmptyFields = Get-FieldCounts @(,$data.Data) @('Body', 'Title', 'Url')
    } else {
        if ($data.Data.Items -isnot [array]) {
            $report.result = 'unexpected_response'
            return $report
        }
        $items = $data.Data.Items
        $report.itemCount = $items.Count
        if ($Name -eq 'zhihu_search') {
            $report.nonEmptyFields = Get-FieldCounts $items @(
                'Title', 'ContentText', 'ContentID', 'ContentType', 'AuthorName',
                'EditTime', 'PublishTime', 'CreatedAt', 'VoteUpCount', 'CommentCount',
                'Url', 'Body', 'ViewCount', 'ReadCount', 'ImpressionCount', 'ExposureCount'
            )
        } elseif ($Name -eq 'collections') {
            $report.nonEmptyFields = Get-FieldCounts $items @('Title', 'Url', 'CreatedAt', 'FavTime')
        } elseif ($Name -eq 'creator_content_stats') {
            $report.nonEmptyFields = Get-FieldCounts $items @('Metrics')
            $report.metricFields = @($items | ForEach-Object {
                if ($_['Metrics'] -is [System.Collections.IDictionary]) {
                    $_['Metrics'].Keys
                }
            } | Sort-Object -Unique)
        }
    }
    $report.result = 'ok'
    return $report
}

$encodedQuery = [uri]::EscapeDataString($Query)
$results = @(
    Invoke-ZhihuProbe 'zhihu_search' "/api/v1/content/zhihu_search?Query=$encodedQuery&Count=$Count"
    Invoke-ZhihuProbe 'zhida_openai' '/v1/chat/completions' @{
        model = 'zhida-fast-1p5'
        messages = @(@{ role = 'user'; content = $Query })
        stream = $false
    }
    if ($IncludeCollections) {
        Invoke-ZhihuProbe 'collections' '/api/v1/user/collections?Limit=3'
    }
    if ($OwnContentUrl) {
        $encodedUrl = [uri]::EscapeDataString($OwnContentUrl)
        Invoke-ZhihuProbe 'content_detail' "/api/v1/user/content_detail?ContentUrl=$encodedUrl"
        Invoke-ZhihuProbe 'creator_content_stats' "/api/v1/user/creator_content_stats?ContentUrl=$encodedUrl"
    }
)
ConvertTo-Json -InputObject $results -Depth 6
if (@($results | Where-Object result -ne 'ok').Count -gt 0) { exit 1 }
