import { test, expect } from '@playwright/test';

test.describe('Campaign Lifecycle E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to login
    await page.goto('/login');
    
    // Fill credentials (assuming these exist from prisma/seed.ts)
    await page.fill('input[name="email"], input[type="email"]', 'admin@example.com');
    await page.fill('input[name="password"], input[type="password"]', 'password123');
    
    // Submit
    await page.click('button[type="submit"]');
    
    // Wait for redirect to dashboard
    await expect(page).toHaveURL('/');
  });

  test('should navigate to campaigns page successfully', async ({ page }) => {
    // Go to campaigns
    await page.goto('/campaigns');
    
    // Verify the page loaded
    await expect(page.locator('h1')).toContainText('Chiến dịch', { ignoreCase: true });
    
    // We will expand this test to create and start a campaign.
    // For now, ensuring the page loads and auth works.
  });
});
