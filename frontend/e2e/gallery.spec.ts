import { expect, test } from "@playwright/test";

const PHOTO_BASE = "https://api.files.drose.io/pepper-photos";
const MAIN_COLOR = [220, 38, 38];

const photos = [
  { id: "media/2016/08/first.webp", path: "media/2016/08/first.webp", year: 2016, month: 8, filename: "first.webp" },
  { id: "media/2016/09/second.webp", path: "media/2016/09/second.webp", year: 2016, month: 9, filename: "second.webp" },
  { id: "media/2016/10/third.webp", path: "media/2016/10/third.webp", year: 2016, month: 10, filename: "third.webp" },
];

const stubs: Record<string, { color: string; width: number; height: number }> = {
  first: { color: "#dc2626", width: 1600, height: 900 },
  second: { color: "#2563eb", width: 1600, height: 900 },
  third: { color: "#16a34a", width: 900, height: 1500 },
};

test("main photo is visible in the gallery", async ({ page }) => {
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort());
  await page.route(/^https:\/\/analytics\.drose\.io\//, (route) => route.abort());
  await page.route(`${PHOTO_BASE}/**`, (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/manifest.json")) {
      return route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          generated_at: "2026-01-01T00:00:00Z",
          total_photos: photos.length,
          timeline: [{ year: 2016, count: photos.length }],
          photos,
        }),
      });
    }

    const name = url.pathname.split("/").pop()?.replace(".webp", "") ?? "";
    const stub = stubs[name] ?? stubs.first;
    return route.fulfill({
      contentType: "image/svg+xml",
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${stub.width}" height="${stub.height}" viewBox="0 0 ${stub.width} ${stub.height}"><rect width="100%" height="100%" fill="${stub.color}"/></svg>`,
    });
  });

  await page.goto("/");

  const main = page.locator(".image-gallery-center img").first();
  await expect(main).toBeAttached();
  await expect
    .poll(() => main.evaluate((el) => { const img = el as HTMLImageElement; return img.complete && img.naturalWidth > 0; }))
    .toBe(true);

  await expect.poll(() => main.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);

  const state = await page.evaluate(() => {
    const img = document.querySelector<HTMLImageElement>(".image-gallery-center img");
    if (!img) return null;

    const chain: Array<{ tag: string; opacity: number; visibility: string }> = [];
    for (let el: Element | null = img; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      chain.push({ tag: el.tagName, opacity: Number(style.opacity), visibility: style.visibility });
    }

    const rect = img.getBoundingClientRect();
    return {
      chain,
      center: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
    };
  });

  expect(state).not.toBeNull();
  const hidden = state!.chain.filter((node) => !(node.opacity > 0) || node.visibility !== "visible");
  expect(hidden).toEqual([]);

  const screenshot = await page.screenshot();
  const pixel = await page.evaluate(
    async ({ base64, x, y }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) return null;

      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      if (!context) return null;
      context.drawImage(image, 0, 0);
      return Array.from(context.getImageData(Math.round(x), Math.round(y), 1, 1).data).slice(0, 3);
    },
    { base64: screenshot.toString("base64"), x: state!.center.x, y: state!.center.y },
  );

  expect(pixel, "main photo centre is inside the rendered page").not.toBeNull();
  pixel!.forEach((channel, index) => {
    expect(Math.abs(channel - MAIN_COLOR[index]), `channel ${index}`).toBeLessThanOrEqual(2);
  });
});
