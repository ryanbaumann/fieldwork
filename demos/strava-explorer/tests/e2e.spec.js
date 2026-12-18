import { test, expect } from '@playwright/test';

test.describe('Strava 3D Explorer E2E Smoke Tests', () => {
  test('App boots without console errors', async ({ page }) => {
    const jsErrors = [];
    const consoleErrors = [];

    page.on('pageerror', err => {
      console.log(`[PAGE ERROR] ${err.stack || err.message}`);
      jsErrors.push(err.message);
    });

    page.on('console', msg => {
      console.log(`[BROWSER CONSOLE] [${msg.type()}] ${msg.text()}`);
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('Google Maps') && !text.includes('status of 404')) {
          consoleErrors.push(text);
        }
      }
    });

    await page.goto('/');
    await page.waitForTimeout(2000);

    expect(jsErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('Unauthenticated state auto-loads featured Alpine Ride and shows demo route pills + Connect Strava', async ({ page }) => {
    await page.goto('/');

    const connectBtn = page.locator('#strava-connect-button');
    await expect(connectBtn).toBeVisible();
    await expect(connectBtn).toHaveText(/Connect Strava/);

    const alpinePill = page.locator('button[data-demo-id="demo-alpine-ride"]');
    const coastalPill = page.locator('button[data-demo-id="demo-coastal-run"]');
    await expect(alpinePill).toBeVisible();
    await expect(coastalPill).toBeVisible();

    const activityName = page.locator('#activity-name');
    await expect(activityName).toHaveText('Alpine Ride');

    const distanceVal = page.locator('#activity-distance');
    await expect(distanceVal).toContainText('mi');

    const elevationVal = page.locator('#activity-elevation');
    await expect(elevationVal).toContainText('ft');

    const elevationPath = page.locator('#elevation-svg path#elevation-area');
    await expect(elevationPath).toBeVisible();
    const dAttribute = await elevationPath.getAttribute('d');
    expect(dAttribute).not.toBeNull();
    expect(dAttribute.length).toBeGreaterThan(0);
  });

  test('Switching demo route pill loads Coastal Run and hides Strava-only filters', async ({ page }) => {
    await page.goto('/');

    const activityFilter = page.locator('#activity-filter');
    await expect(activityFilter).toBeHidden();

    const coastalPill = page.locator('button[data-demo-id="demo-coastal-run"]');
    await coastalPill.click();

    await expect(page.locator('#activity-name')).toHaveText('Coastal Run');
  });
});
