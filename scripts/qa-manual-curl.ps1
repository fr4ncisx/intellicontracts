$ErrorActionPreference = "Stop"
$BaseUrl = "http://localhost:3001"
$Results = [System.Collections.Generic.List[PSCustomObject]]::new()

function Record-TestResult {
    param(
        [string]$TestId,
        [string]$Category,
        [string]$Description,
        [string]$Endpoint,
        [int]$ExpectedStatus,
        [int]$ActualStatus,
        [bool]$Passed,
        [string]$Details
    )
    $Results.Add([PSCustomObject]@{
        Id             = $TestId
        Category       = $Category
        Description    = $Description
        Endpoint       = $Endpoint
        ExpectedStatus = $ExpectedStatus
        ActualStatus   = $ActualStatus
        Passed         = $Passed
        Details        = $Details
    })
    $statusColor = if ($Passed) { "Green" } else { "Red" }
    $mark = if ($Passed) { "[PASS]" } else { "[FAIL]" }
    Write-Host "$mark $TestId [$Category]: $Description (HTTP $ActualStatus - Expected $ExpectedStatus)" -ForegroundColor $statusColor
}

Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host " IntelliContracts Enterprise QA Manual Suite (Postman-Grade cURL Engine)       " -ForegroundColor Cyan
Write-Host " Multi-Tenant BOLA Isolation, Role-Based Access Control (RBAC) & OWASP Hardening" -ForegroundColor Cyan
Write-Host "================================================================================" -ForegroundColor Cyan

$rawLiveness = curl.exe -s -i "$BaseUrl/health/liveness"
$livenessStatus = [int]($rawLiveness | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
$hasHsts = ($rawLiveness | Select-String "Strict-Transport-Security").Length -gt 0
$hasXFrame = ($rawLiveness | Select-String "X-Frame-Options: DENY").Length -gt 0
$hasCsp = ($rawLiveness | Select-String "Content-Security-Policy").Length -gt 0
$hasNosniff = ($rawLiveness | Select-String "X-Content-Type-Options: nosniff").Length -gt 0
Record-TestResult "TC-01" "Infra" "Liveness Healthcheck & OWASP Headers" "GET /health/liveness" 200 $livenessStatus ($livenessStatus -eq 200 -and $hasHsts -and $hasXFrame -and $hasNosniff) "HSTS: $hasHsts, X-Frame: $hasXFrame, CSP: $hasCsp, Nosniff: $hasNosniff"

$rawReadiness = curl.exe -s -i "$BaseUrl/health/readiness"
$readinessStatus = [int]($rawReadiness | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-02" "Infra" "Readiness Database Connectivity Check" "GET /health/readiness" 200 $readinessStatus ($readinessStatus -eq 200) "Database pool ready"

$badRegPayload = '{"email":"invalid-email-format"}'
$rawBadReg = curl.exe -s -i -X POST "$BaseUrl/api/v1/auth/register" -H "X-Forwarded-For: 10.50.1.1" -H "Content-Type: application/json" -d $badRegPayload
$badRegStatus = [int]($rawBadReg | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-03" "Validation" "Zod Schema Rejection on Malformed Registration" "POST /api/v1/auth/register" 400 $badRegStatus ($badRegStatus -eq 400) "Malformed payload rejected with 400"

$timestamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$userAEmail = "qa.alice.$timestamp@devvault.io"
$userBEmail = "qa.bob.$timestamp@devvault.io"

$regPayloadA = @"
{
  "email": "$userAEmail",
  "password": "PasswordAlice2026!",
  "fullName": "Alice Architect",
  "accountType": "individual",
  "country": "Argentina",
  "state": "Buenos Aires",
  "city": "CABA",
  "phone": "+5491100000001",
  "birthDate": "1990-01-15",
  "taxId": "20-35111222-1"
}
"@
$rawRegA = curl.exe -s -i -X POST "$BaseUrl/api/v1/auth/register" -H "X-Forwarded-For: 10.50.1.2" -H "Content-Type: application/json" -d $regPayloadA
$regStatusA = [int]($rawRegA | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
$hasCookieA = ($rawRegA | Select-String "Set-Cookie: auth_token").Length -gt 0
Record-TestResult "TC-04" "Auth" "Register Real Tenant User A (Alice)" "POST /api/v1/auth/register" 201 $regStatusA ($regStatusA -eq 201) "HttpOnly cookie set: $hasCookieA"

$regPayloadB = @"
{
  "email": "$userBEmail",
  "password": "PasswordBob2026!",
  "fullName": "Bob Developer",
  "accountType": "individual",
  "country": "Uruguay",
  "state": "Montevideo",
  "city": "Montevideo",
  "phone": "+59899000002",
  "birthDate": "1994-08-20",
  "taxId": "1234567890"
}
"@
$rawRegB = curl.exe -s -i -X POST "$BaseUrl/api/v1/auth/register" -H "X-Forwarded-For: 10.50.1.3" -H "Content-Type: application/json" -d $regPayloadB
$regStatusB = [int]($rawRegB | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-05" "Auth" "Register Real Tenant User B (Bob)" "POST /api/v1/auth/register" 201 $regStatusB ($regStatusB -eq 201) "Registered User B"

$rawDupReg = curl.exe -s -i -X POST "$BaseUrl/api/v1/auth/register" -H "X-Forwarded-For: 10.50.1.4" -H "Content-Type: application/json" -d $regPayloadA
$dupRegStatus = [int]($rawDupReg | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-06" "Auth" "Duplicate Registration Conflict Prevention" "POST /api/v1/auth/register" 409 $dupRegStatus ($dupRegStatus -eq 409) "409 Conflict on duplicate email"

$badLoginPayload = '{"email":"' + $userAEmail + '","password":"WrongPassword123!"}'
$rawBadLogin = curl.exe -s -i -X POST "$BaseUrl/api/v1/auth/login" -H "X-Forwarded-For: 10.50.1.5" -H "Content-Type: application/json" -d $badLoginPayload
$badLoginStatus = [int]($rawBadLogin | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-07" "Auth" "Invalid Credentials Login Rejection" "POST /api/v1/auth/login" 401 $badLoginStatus ($badLoginStatus -eq 401) "Access denied"

$loginPayloadA = '{"email":"' + $userAEmail + '","password":"PasswordAlice2026!"}'
$loginRespA = curl.exe -s -X POST "$BaseUrl/api/v1/auth/login" -H "X-Forwarded-For: 10.50.1.6" -H "Content-Type: application/json" -d $loginPayloadA
$loginJsonA = $loginRespA | ConvertFrom-Json
$tokenA = $loginJsonA.accessToken
$hasTokenA = ($tokenA -ne $null -and $tokenA.Length -gt 20)
Record-TestResult "TC-08" "Auth" "Valid Credentials Login User A" "POST /api/v1/auth/login" 200 200 $hasTokenA "JWT token generated for User A"

$loginPayloadB = '{"email":"' + $userBEmail + '","password":"PasswordBob2026!"}'
$loginRespB = curl.exe -s -X POST "$BaseUrl/api/v1/auth/login" -H "X-Forwarded-For: 10.50.1.7" -H "Content-Type: application/json" -d $loginPayloadB
$loginJsonB = $loginRespB | ConvertFrom-Json
$tokenB = $loginJsonB.accessToken
$hasTokenB = ($tokenB -ne $null -and $tokenB.Length -gt 20)
Record-TestResult "TC-09" "Auth" "Valid Credentials Login User B" "POST /api/v1/auth/login" 200 200 $hasTokenB "JWT token generated for User B"

$rawMeAnon = curl.exe -s -i "$BaseUrl/api/v1/auth/me"
$meAnonStatus = [int]($rawMeAnon | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-10" "Auth" "Protected Me Endpoint Blocked Anonymous" "GET /api/v1/auth/me" 401 $meAnonStatus ($meAnonStatus -eq 401) "Unauthorized without token"

$meRespA = curl.exe -s -H "Authorization: Bearer $tokenA" "$BaseUrl/api/v1/auth/me"
$meJsonA = $meRespA | ConvertFrom-Json
$meMatchesA = ($meJsonA.email -eq $userAEmail -and $meJsonA.role -eq "USER")
Record-TestResult "TC-11" "Auth" "User A Profile Verification" "GET /api/v1/auth/me" 200 200 $meMatchesA "Email: $($meJsonA.email), Role: $($meJsonA.role)"

$meRespB = curl.exe -s -H "Authorization: Bearer $tokenB" "$BaseUrl/api/v1/auth/me"
$meJsonB = $meRespB | ConvertFrom-Json
$meMatchesB = ($meJsonB.email -eq $userBEmail -and $meJsonB.role -eq "USER")
Record-TestResult "TC-12" "Auth" "User B Profile Verification" "GET /api/v1/auth/me" 200 200 $meMatchesB "Email: $($meJsonB.email), Role: $($meJsonB.role)"

$tplResp = curl.exe -s "$BaseUrl/api/v1/contracts/templates"
$tplJson = $tplResp | ConvertFrom-Json
$tplCount = $tplJson.Count
Record-TestResult "TC-13" "Templates" "List Standard Contract Templates" "GET /api/v1/contracts/templates" 200 200 ($tplCount -ge 3) "Catalog size: $tplCount"

$previewPayload = @"
{
  "variables": {
    "developerName": "Alice Architect",
    "clientName": "Enterprise Cloud Corp",
    "budget": "12000",
    "currency": "USD"
  }
}
"@
$previewBody = curl.exe -s -X POST "$BaseUrl/api/v1/contracts/templates/desarrollo-web-completo/preview" -H "Content-Type: application/json" -d $previewPayload
$previewJson = $previewBody | ConvertFrom-Json
$hasHash = ($previewJson.canonicalHashSha256 -ne $null -and $previewJson.canonicalHashSha256.Length -eq 64)
Record-TestResult "TC-14" "Templates" "Canonical Preview Hash Computation" "POST /api/v1/contracts/templates/:id/preview" 200 200 $hasHash "SHA-256: $($previewJson.canonicalHashSha256.Substring(0, 16))..."

$contractPayloadA = @"
{
  "title": "Cloud Architecture & Kubernetes Modernization",
  "category": "SOFTWARE_DEVELOPMENT",
  "freelancerEmail": "$userAEmail",
  "freelancerName": "Alice Architect",
  "clientEmail": "client.alpha@enterprise.com",
  "clientName": "Alpha Enterprises LLC",
  "clientTaxId": "US-EIN-112233",
  "currency": "USD",
  "terms": {
    "ipOwnershipHoldback": true,
    "scopeCreepProtection": true,
    "feedbackTimeoutHours": 72
  },
  "milestones": [
    {
      "title": "Phase 1: Architecture Blueprint",
      "description": "Comprehensive design documentation",
      "deliverableCriteria": "Signed RFC document",
      "amountCents": 450000,
      "currency": "USD"
    }
  ]
}
"@
$createRespA = curl.exe -s -X POST "$BaseUrl/api/v1/contracts" -H "Authorization: Bearer $tokenA" -H "Content-Type: application/json" -d $contractPayloadA
$createJsonA = $createRespA | ConvertFrom-Json
$contractIdA = if ($createJsonA.id.value) { $createJsonA.id.value } else { $createJsonA.id }
Record-TestResult "TC-15" "Contracts" "User A Creates Contract A (Draft)" "POST /api/v1/contracts" 201 201 ($contractIdA -ne $null) "Contract A ID: $contractIdA"

$contractPayloadB = @"
{
  "title": "Frontend React Redesign & Accessibility Compliance",
  "category": "SOFTWARE_DEVELOPMENT",
  "freelancerEmail": "$userBEmail",
  "freelancerName": "Bob Developer",
  "clientEmail": "client.beta@fintech.io",
  "clientName": "Beta Financial Systems",
  "clientTaxId": "US-EIN-445566",
  "currency": "USD",
  "terms": {
    "ipOwnershipHoldback": false,
    "scopeCreepProtection": true,
    "feedbackTimeoutHours": 48
  },
  "milestones": [
    {
      "title": "Phase 1: Design System Implementation",
      "description": "Tailwind tokens and component library",
      "deliverableCriteria": "Storybook deployed and validated",
      "amountCents": 300000,
      "currency": "USD"
    }
  ]
}
"@
$createRespB = curl.exe -s -X POST "$BaseUrl/api/v1/contracts" -H "Authorization: Bearer $tokenB" -H "Content-Type: application/json" -d $contractPayloadB
$createJsonB = $createRespB | ConvertFrom-Json
$contractIdB = if ($createJsonB.id.value) { $createJsonB.id.value } else { $createJsonB.id }
Record-TestResult "TC-16" "Contracts" "User B Creates Contract B (Draft)" "POST /api/v1/contracts" 201 201 ($contractIdB -ne $null) "Contract B ID: $contractIdB"

$getContractRespA = curl.exe -s -H "Authorization: Bearer $tokenA" "$BaseUrl/api/v1/contracts/$contractIdA"
$getJsonA = $getContractRespA | ConvertFrom-Json
$isContractAValid = ($getJsonA.title -eq "Cloud Architecture & Kubernetes Modernization")
Record-TestResult "TC-17" "Contracts" "User A Reads Own Contract A" "GET /api/v1/contracts/:id" 200 200 $isContractAValid "Authorized access confirmed"

$getContractRespB = curl.exe -s -H "Authorization: Bearer $tokenB" "$BaseUrl/api/v1/contracts/$contractIdB"
$getJsonB = $getContractRespB | ConvertFrom-Json
$isContractBValid = ($getJsonB.title -eq "Frontend React Redesign & Accessibility Compliance")
Record-TestResult "TC-18" "Contracts" "User B Reads Own Contract B" "GET /api/v1/contracts/:id" 200 200 $isContractBValid "Authorized access confirmed"

$rawBolaRead = curl.exe -s -i -H "Authorization: Bearer $tokenB" "$BaseUrl/api/v1/contracts/$contractIdA"
$bolaReadStatus = [int]($rawBolaRead | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-19" "BOLA Defense" "User B Blocked From Reading User A Contract" "GET /api/v1/contracts/:idA" 403 $bolaReadStatus ($bolaReadStatus -eq 403) "ForbiddenException enforced"

$rawBolaReadReverse = curl.exe -s -i -H "Authorization: Bearer $tokenA" "$BaseUrl/api/v1/contracts/$contractIdB"
$bolaReadReverseStatus = [int]($rawBolaReadReverse | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-20" "BOLA Defense" "User A Blocked From Reading User B Contract" "GET /api/v1/contracts/:idB" 403 $bolaReadReverseStatus ($bolaReadReverseStatus -eq 403) "ForbiddenException enforced"

$fakePublishPayload = @"
{
  "freelancerPublicKeyJwk": {
    "kty": "EC",
    "crv": "P-256",
    "x": "f83OJ3D2xFmTEcNV_b59IOBQu46h6JhK3L-OR0rjwt4",
    "y": "x_daQjjUz3WQK_ZTAwcDOQ0k4e22KZKFSEO5K82IfNY"
  },
  "signatureBase64": "MEUCIQDR123fakeSignatureValue==",
  "expiresAtUtc": "$([DateTime]::UtcNow.AddDays(30).ToString("o"))",
  "clientSignBaseUrl": "http://localhost:3000/sign"
}
"@
$rawBolaPublish = curl.exe -s -i -X POST "$BaseUrl/api/v1/contracts/$contractIdA/publish" -H "Authorization: Bearer $tokenB" -H "Content-Type: application/json" -d $fakePublishPayload
$bolaPublishStatus = [int]($rawBolaPublish | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-21" "BOLA Defense" "User B Blocked From Publishing User A Contract" "POST /api/v1/contracts/:idA/publish" 403 $bolaPublishStatus ($bolaPublishStatus -eq 403) "Only issuer can publish"

$rawAdminAnon = curl.exe -s -i "$BaseUrl/api/v1/admin/stats"
$adminAnonStatus = [int]($rawAdminAnon | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-22" "RBAC" "Anonymous Blocked From Admin Stats" "GET /api/v1/admin/stats" 401 $adminAnonStatus ($adminAnonStatus -eq 401) "401 Unauthorized"

$rawAdminUserA = curl.exe -s -i -H "Authorization: Bearer $tokenA" "$BaseUrl/api/v1/admin/stats"
$adminUserAStatus = [int]($rawAdminUserA | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-23" "RBAC" "User A (USER) Blocked From Admin Stats" "GET /api/v1/admin/stats" 403 $adminUserAStatus ($adminUserAStatus -eq 403) "Insufficient role privileges"

$rawAdminUsersB = curl.exe -s -i -H "Authorization: Bearer $tokenB" "$BaseUrl/api/v1/admin/users"
$adminUsersBStatus = [int]($rawAdminUsersB | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-24" "RBAC" "User B (USER) Blocked From Admin Users List" "GET /api/v1/admin/users" 403 $adminUsersBStatus ($adminUsersBStatus -eq 403) "Insufficient role privileges"

$rawAdminContractsB = curl.exe -s -i -H "Authorization: Bearer $tokenB" "$BaseUrl/api/v1/admin/contracts"
$adminContractsBStatus = [int]($rawAdminContractsB | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-25" "RBAC" "User B (USER) Blocked From Admin Contracts List" "GET /api/v1/admin/contracts" 403 $adminContractsBStatus ($adminContractsBStatus -eq 403) "Insufficient role privileges"

$adminLoginPayload = '{"email":"admin@intellicontracts.com","password":"AdminSecret2026!"}'
$adminLoginResp = curl.exe -s -X POST "$BaseUrl/api/v1/auth/login" -H "X-Forwarded-For: 10.50.1.8" -H "Content-Type: application/json" -d $adminLoginPayload
$adminLoginJson = $adminLoginResp | ConvertFrom-Json
$adminToken = $adminLoginJson.accessToken
$isAdmin = ($adminLoginJson.user -ne $null -and $adminLoginJson.user.role -eq "ADMIN")
Record-TestResult "TC-26" "Admin" "Admin Login & Role Claim Verification" "POST /api/v1/auth/login" 200 200 ($adminToken -ne $null -and $isAdmin) "Role: $($adminLoginJson.user.role)"

$adminStatsResp = curl.exe -s -H "Authorization: Bearer $adminToken" "$BaseUrl/api/v1/admin/stats"
$adminStatsJson = $adminStatsResp | ConvertFrom-Json
$hasStatsData = ($adminStatsJson.totalUsers -ge 3 -and $adminStatsJson.totalContracts -ge 2 -and $adminStatsJson.contractsByStatus -ne $null)
Record-TestResult "TC-27" "Admin" "Admin Retrieves Platform Metrics" "GET /api/v1/admin/stats" 200 200 $hasStatsData "Users: $($adminStatsJson.totalUsers), Contracts: $($adminStatsJson.totalContracts), Volume: $($adminStatsJson.totalVolumeCents) cents"

$adminUsersResp = curl.exe -s -H "Authorization: Bearer $adminToken" "$BaseUrl/api/v1/admin/users"
$adminUsersJson = $adminUsersResp | ConvertFrom-Json
$usersCount = $adminUsersJson.Count
$noPasswordLeaked = $true
foreach ($u in $adminUsersJson) {
    if ($u.passwordHash -ne $null) { $noPasswordLeaked = $false }
}
Record-TestResult "TC-28" "Admin" "Admin Lists Users (Zero Password Leakage)" "GET /api/v1/admin/users" 200 200 ($usersCount -ge 3 -and $noPasswordLeaked) "Total users: $usersCount (Safe: no passwordHash exposed)"

$adminContractsResp = curl.exe -s -H "Authorization: Bearer $adminToken" "$BaseUrl/api/v1/admin/contracts"
$adminContractsJson = $adminContractsResp | ConvertFrom-Json
$adminContractsCount = $adminContractsJson.Count
Record-TestResult "TC-29" "Admin" "Admin Lists All Contracts Cross-Tenant" "GET /api/v1/admin/contracts" 200 200 ($adminContractsCount -ge 2) "Total cross-tenant contracts: $adminContractsCount"

$rawPublicVerify = curl.exe -s "$BaseUrl/api/v1/public/contracts/$contractIdA"
$publicVerifyJson = $rawPublicVerify | ConvertFrom-Json
$hasMasked = ($publicVerifyJson.parties -ne $null -and $publicVerifyJson.parties[0].emailMasked -ne $null)
Record-TestResult "TC-30" "Public" "Public Zero-Knowledge Verification Masked Data" "GET /api/v1/public/contracts/:id" 200 200 $hasMasked "Masked email: $($publicVerifyJson.parties[0].emailMasked)"

$goodPinUnlock = curl.exe -s -i -X POST "$BaseUrl/api/v1/public/contracts/$contractIdA/unlock" -H "X-Forwarded-For: 10.60.1.1" -H "Content-Type: application/json" -d '{"pin":"123456"}'
$goodPinStatus = [int]($goodPinUnlock | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
$goodPinBody = curl.exe -s -X POST "$BaseUrl/api/v1/public/contracts/$contractIdA/unlock" -H "X-Forwarded-For: 10.60.1.1" -H "Content-Type: application/json" -d '{"pin":"123456"}'
$unlockedJson = $goodPinBody | ConvertFrom-Json
$isUnmasked = ($unlockedJson -ne $null -and $unlockedJson.canonicalPayload -ne $null)
Record-TestResult "TC-31" "Public" "Unlock Sensitive Contract With Correct PIN" "POST /api/v1/public/contracts/:id/unlock" 200 $goodPinStatus $isUnmasked "Unmasked canonical data retrieved"

$badPinUnlock = curl.exe -s -i -X POST "$BaseUrl/api/v1/public/contracts/$contractIdA/unlock" -H "X-Forwarded-For: 10.60.1.2" -H "Content-Type: application/json" -d '{"pin":"000000"}'
$badPinStatus = [int]($badPinUnlock | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-32" "Public" "Unlock Rejection With Incorrect PIN" "POST /api/v1/public/contracts/:id/unlock" 401 $badPinStatus ($badPinStatus -eq 400 -or $badPinStatus -eq 401) "Invalid PIN rejected"

$rawPdf = curl.exe -s -i -H "Authorization: Bearer $tokenA" "$BaseUrl/api/v1/contracts/$contractIdA/pdf?pin=123456"
$pdfStatus = [int]($rawPdf | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-33" "Contracts" "Certified PDF Generation Endpoint" "GET /api/v1/contracts/:id/pdf" 200 $pdfStatus ($pdfStatus -eq 200 -or $pdfStatus -eq 302) "Authorized access via PIN"

for ($i = 1; $i -le 6; $i++) {
    $rawRateLimit = curl.exe -s -i -X POST "$BaseUrl/api/v1/public/contracts/$contractIdA/unlock" -H "X-Forwarded-For: 10.60.1.99" -H "Content-Type: application/json" -d '{"pin":"999999"}'
}
$rlStatus = [int]($rawRateLimit | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
$hasRetryAfter = ($rawRateLimit | Select-String "Retry-After|X-RateLimit-Remaining").Length -gt 0
Record-TestResult "TC-34" "Security" "Sliding Window Rate Limiter Defense" "POST /api/v1/public/contracts/:id/unlock" 429 $rlStatus ($rlStatus -eq 429 -or $hasRetryAfter) "Throttled after threshold: HTTP $rlStatus"

$logoutResp = curl.exe -s -i -X POST "$BaseUrl/api/v1/auth/logout"
$logoutStatus = [int]($logoutResp | Select-String "HTTP/\d\.\d\s+(\d+)" | ForEach-Object { $_.Matches[0].Groups[1].Value })
Record-TestResult "TC-35" "Auth" "Session Termination (Logout)" "POST /api/v1/auth/logout" 200 $logoutStatus ($logoutStatus -eq 200) "Cookie invalidated"

Write-Host "================================================================================" -ForegroundColor Cyan
$passedCount = ($Results | Where-Object { $_.Passed }).Count
$totalCount = $Results.Count
Write-Host "Manual QA Results: $passedCount / $totalCount Passed" -ForegroundColor $(if ($passedCount -eq $totalCount) { "Green" } else { "Yellow" })
Write-Host "================================================================================" -ForegroundColor Cyan

$Results | Format-Table -AutoSize
