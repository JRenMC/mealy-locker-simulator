import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
await page.goto("file:///C:/Users/hp/.copilot/chats/03dd4ce6-3de5-4f6a-8cff-34ac25b53b06/public/icon.svg");
await page.screenshot({ path: "public/icon-512.png" });
await page.setViewportSize({ width: 192, height: 192 });
await page.screenshot({ path: "public/icon-192.png" });
await browser.close();
