# Webhook Testing Script for Windows PowerShell
# Usage: .\test-webhooks.ps1

$API_KEY = "ac360cada3e9cdfcd034251bebef81657f013474ac9b3432d6527d8dacd258bb"  # Your API key from .env
$BASE_URL = "http://localhost:3000"

Write-Host "🚀 Webhook Testing Script" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Test if service is running
Write-Host "📡 Checking if service is running..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "$BASE_URL/health" -TimeoutSec 2
    Write-Host "✅ Service is running!" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "❌ Service is not running. Please start it with: npm run start:dev" -ForegroundColor Red
    exit 1
}

$headers = @{
    "Content-Type" = "application/json"
    "X-API-Key" = $API_KEY
}

# Test 1: GitHub Push Event
Write-Host "Test 1: GitHub Push Event" -ForegroundColor Cyan
$body = @{
    source = "github"
    event = "push"
    payload = @{
        ref = "refs/heads/main"
        commits = @(@{ sha = "abc123"; message = "Test commit" })
        repository = @{ full_name = "user/repo" }
        sender = @{ login = "testuser" }
    }
} | ConvertTo-Json -Depth 10

try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $headers -Body $body
    Write-Host "✅ Status: $($response.message)" -ForegroundColor Green
    Write-Host "   ID: $($response.id)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Test 2: Stripe Payment
Write-Host "Test 2: Stripe Payment Intent" -ForegroundColor Cyan
$body = @{
    source = "stripe"
    event = "payment_intent.succeeded"
    payload = @{
        id = "pi_test_123"
        amount = 5000
        currency = "usd"
        customer = "cus_test_123"
    }
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $headers -Body $body
    Write-Host "✅ Status: $($response.message)" -ForegroundColor Green
    Write-Host "   ID: $($response.id)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Test 3: Slack Message
Write-Host "Test 3: Slack Message Posted" -ForegroundColor Cyan
$body = @{
    source = "slack"
    event = "message.posted"
    payload = @{
        channel = "general"
        user = "U123456"
        text = "Hello from test script!"
        team = "T123456"
    }
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $headers -Body $body
    Write-Host "✅ Status: $($response.message)" -ForegroundColor Green
    Write-Host "   ID: $($response.id)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Test 4: Custom Source
Write-Host "Test 4: Custom Webhook Source" -ForegroundColor Cyan
$body = @{
    source = "custom-service"
    event = "user.registered"
    payload = @{
        userId = "12345"
        email = "test@example.com"
        timestamp = (Get-Date -Format "o")
    }
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $headers -Body $body
    Write-Host "✅ Status: $($response.message)" -ForegroundColor Green
    Write-Host "   ID: $($response.id)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Test 5: Idempotency Test
Write-Host "Test 5: Idempotency Test (Duplicate Detection)" -ForegroundColor Cyan
$idempotencyHeaders = $headers.Clone()
$idempotencyHeaders["X-Event-Id"] = "test-event-unique-123"

$body = @{
    source = "test"
    event = "idempotency.test"
    payload = @{ data = "test" }
} | ConvertTo-Json

Write-Host "   Sending first request..." -ForegroundColor Gray
try {
    $response1 = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $idempotencyHeaders -Body $body
    Write-Host "   ✅ First request: $($response1.message)" -ForegroundColor Green
    
    Start-Sleep -Milliseconds 500
    
    Write-Host "   Sending duplicate request..." -ForegroundColor Gray
    $response2 = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $idempotencyHeaders -Body $body
    
    if ($response2.duplicate -eq $true) {
        Write-Host "   ✅ Duplicate detected correctly!" -ForegroundColor Green
        Write-Host "   Same ID: $($response1.id) = $($response2.id)" -ForegroundColor Gray
    } else {
        Write-Host "   ⚠️  Duplicate not detected" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Test 6: Validation Error Test
Write-Host "Test 6: Validation Error (Missing Field)" -ForegroundColor Cyan
$body = @{
    source = "github"
    # Missing 'event' field
    payload = @{ test = "data" }
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/webhooks" -Method Post -Headers $headers -Body $body
    Write-Host "⚠️  Expected error but got success" -ForegroundColor Yellow
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "✅ Correctly rejected (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "❌ Unexpected error: $($_.Exception.Message)" -ForegroundColor Red
    }
}
Write-Host ""

# Test 7: List Webhooks
Write-Host "Test 7: List All Webhooks" -ForegroundColor Cyan
try {
    $listHeaders = @{ "X-API-Key" = $API_KEY }
    $webhooks = Invoke-RestMethod -Uri "$BASE_URL/webhooks?limit=10" -Headers $listHeaders
    Write-Host "✅ Found $($webhooks.count) webhooks" -ForegroundColor Green
    
    if ($webhooks.webhooks.Count -gt 0) {
        Write-Host "   Recent webhooks:" -ForegroundColor Gray
        $webhooks.webhooks | Select-Object -First 3 | ForEach-Object {
            Write-Host "   - [$($_.source)] $($_.event) at $($_.receivedAt)" -ForegroundColor Gray
        }
    }
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Test 8: Filter by Source
Write-Host "Test 8: Filter Webhooks by Source (GitHub)" -ForegroundColor Cyan
try {
    $filtered = Invoke-RestMethod -Uri "$BASE_URL/webhooks?source=github" -Headers $listHeaders
    Write-Host "✅ Found $($filtered.count) GitHub webhooks" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# Summary
Write-Host "================================" -ForegroundColor Cyan
Write-Host "✅ Testing Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📊 View all webhooks at: http://localhost:3000/webhooks?api_key=$API_KEY" -ForegroundColor Cyan
Write-Host "🏥 Health check at: http://localhost:3000/health" -ForegroundColor Cyan
