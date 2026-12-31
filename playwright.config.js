import { defineConfig, devices } from "@playwright/test";

// CHROME_PATH lets a machine use its own Chrome instead of Playwright's.
const launchOptions = {
  args: ["--enable-unsafe-swiftshader"], // draws the water on machines without a graphics chip
  ...(process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }),
};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  workers: process.env.CI ? 1 : undefined,
  use: { baseURL: "http://localhost:4173" },
  // ENGINES=1 runs Safari's engine and Firefox instead. GitHub does this on every push.
  projects: process.env.ENGINES
    ? [
        { name: "iphone", use: { ...devices["iPhone 15"] } },
        { name: "safari", use: { ...devices["Desktop Safari"] } },
        { name: "firefox", use: { ...devices["Desktop Firefox"], launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true } } } },
      ]
    : [
        { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions } },
        { name: "phone", use: { ...devices["Pixel 7"], launchOptions } },
      ],
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
