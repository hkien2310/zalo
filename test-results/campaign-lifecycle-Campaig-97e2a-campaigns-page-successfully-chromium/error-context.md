# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: campaign-lifecycle.spec.ts >> Campaign Lifecycle E2E >> should navigate to campaigns page successfully
- Location: tests/e2e/campaign-lifecycle.spec.ts:19:7

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('h1')
Expected substring: "Chiến dịch"
Received string:    "Campaigns"
Timeout: 5000ms

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('h1')
    14 × locator resolved to <h1 class="text-3xl font-bold tracking-tight">Campaigns</h1>
       - unexpected value "Campaigns"

```

```yaml
- heading "Campaigns" [level=1]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Campaign Lifecycle E2E', () => {
  4  |   test.beforeEach(async ({ page }) => {
  5  |     // Navigate to login
  6  |     await page.goto('/login');
  7  |     
  8  |     // Fill credentials (assuming these exist from prisma/seed.ts)
  9  |     await page.fill('input[name="email"], input[type="email"]', 'admin@example.com');
  10 |     await page.fill('input[name="password"], input[type="password"]', 'password123');
  11 |     
  12 |     // Submit
  13 |     await page.click('button[type="submit"]');
  14 |     
  15 |     // Wait for redirect to dashboard
  16 |     await expect(page).toHaveURL('/');
  17 |   });
  18 | 
  19 |   test('should navigate to campaigns page successfully', async ({ page }) => {
  20 |     // Go to campaigns
  21 |     await page.goto('/campaigns');
  22 |     
  23 |     // Verify the page loaded
> 24 |     await expect(page.locator('h1')).toContainText('Chiến dịch', { ignoreCase: true });
     |                                      ^ Error: expect(locator).toContainText(expected) failed
  25 |     
  26 |     // We will expand this test to create and start a campaign.
  27 |     // For now, ensuring the page loads and auth works.
  28 |   });
  29 | });
  30 | 
```