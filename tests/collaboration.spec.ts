import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const titles = [
  "Sponsored post",
  "Custom carousel",
  "Two-post campaign",
  "On-camera walkthrough",
];
const labels = [
  "IMAGE OR VIDEO",
  "VISUAL STORYTELLING",
  "CONNECTED CONTENT",
  "FACE-TO-CAMERA VIDEO",
];
const linkedinURL = "https://www.linkedin.com/in/adityajamwal02/";

for (const theme of ["light", "dark"] as const) {
  test(`all four glass collaboration cards gain a hover shadow without becoming clickable in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    // Four accessibility scans, one for each hovered card.
    test.slow();
    await page.emulateMedia({
      colorScheme: theme,
      reducedMotion: "no-preference",
    });
    await page.goto("./#content");
    const cards = page.locator(".collaboration-format");
    await expect(cards).toHaveCount(4);
    for (const [index, card] of (await cards.all()).entries()) {
      await card.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      await expect(card).toHaveCSS("transform", "none");
      const initialShadow = await card.evaluate(
        (element) => getComputedStyle(element).boxShadow,
      );
      await expect(card).toHaveCSS(
        "backdrop-filter",
        "blur(16px) saturate(1.3)",
      );
      expect(
        await card.evaluate(
          (element) => getComputedStyle(element).backgroundImage,
        ),
      ).toContain("linear-gradient");
      await expect(card.locator("a, button, input, [tabindex]")).toHaveCount(0);
      expect(await card.getAttribute("tabindex")).toBeNull();
      expect(await card.getAttribute("role")).toBeNull();
      await expect(card).toHaveCSS("cursor", "default");
      await card.hover();
      await expect
        .poll(() =>
          card.evaluate((element) => getComputedStyle(element).boxShadow),
        )
        .not.toBe(initialShadow);
      await expect(card).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -4)");
      const beforeURL = page.url();
      await card.click();
      expect(page.url()).toBe(beforeURL);
      await expect(card).not.toBeFocused();
      await card.screenshot({
        path: testInfo.outputPath(`glass-hover-${theme}-${index}.png`),
      });
      const accessibility = await new AxeBuilder({ page })
        .include(".collaboration-formats")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(accessibility.violations).toEqual([]);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await cards.first().hover();
    await expect(cards.first()).toHaveCSS("transform", "none");
    await expect(cards.first()).toHaveCSS("transition-duration", "0s");
  });
}

test("touch users can read glass collaboration cards without hover motion or new tab stops", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
  });
  try {
    const page = await context.newPage();
    await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:4173");
    const card = page.locator(".collaboration-format").first();
    await card.scrollIntoViewIfNeeded();
    await card.tap();
    await expect(card).toHaveCSS("transform", "none");
    await expect(card).not.toBeFocused();
    await expect(card.locator("a,button,[tabindex]")).toHaveCount(0);
  } finally {
    await context.close();
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`collaboration formats have no pricing and stay accessible in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("./#content");
      await page.evaluate(() => document.fonts.ready);
      const formats = page.getByRole("region", {
        name: "Your story. The right format.",
      });
      await formats.scrollIntoViewIfNeeded();
      await expect(formats.locator(".collaboration-format")).toHaveCount(4);
      await expect(formats.getByRole("heading", { level: 4 })).toHaveText(
        titles,
      );
      await expect(
        formats.locator(".collaboration-format-topline > span:first-child"),
      ).toHaveText(labels);
      await expect(formats).toContainText("two sponsored LinkedIn posts");
      await expect(formats).toContainText("personalized technical walkthrough");
      await expect(formats).toContainText("brand-supplied or custom assets");
      await expect(formats).not.toContainText(
        /[$₹€£]|\b(?:price|pricing|399|799|999|book now|weekly|polling)\b/i,
      );
      await expect(formats.locator("form,input,iframe,button")).toHaveCount(0);
      expect(
        await formats.evaluate((element) =>
          element.previousElementSibling?.classList.contains(
            "creator-collaborations",
          ),
        ),
      ).toBe(true);
      const cards = await formats
        .locator(".collaboration-format")
        .evaluateAll((elements) =>
          elements.map((element) => {
            const bounds = element.getBoundingClientRect();
            const heading = element.querySelector("h4")!;
            return {
              x: bounds.x,
              right: bounds.right,
              top: bounds.top,
              bottom: bounds.bottom,
              font: getComputedStyle(heading).fontFamily,
              overflows: element.scrollWidth > element.clientWidth,
            };
          }),
        );
      for (const card of cards) {
        expect(card.x).toBeGreaterThanOrEqual(0);
        expect(card.right).toBeLessThanOrEqual(width);
        expect(card.overflows).toBe(false);
        expect(card.font).toContain("Google Sans");
      }
      if (width <= 700) {
        expect(cards[1].top).toBeGreaterThanOrEqual(cards[0].bottom);
      } else {
        expect(cards[1].top).toBe(cards[0].top);
        expect(cards[1].x).toBeGreaterThanOrEqual(cards[0].right);
        expect(cards[2].top).toBeGreaterThanOrEqual(cards[0].bottom);
      }
      const discuss = formats.getByRole("link", {
        name: "Discuss a collaboration",
      });
      await expect(discuss).toHaveAttribute("href", linkedinURL);
      await expect(discuss).toHaveAttribute("target", "_blank");
      await expect(discuss).toHaveAttribute("rel", "noreferrer");
      await discuss.focus();
      await expect(discuss).toBeFocused();
      const accessibility = await new AxeBuilder({ page })
        .include(".collaboration-formats")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(accessibility.violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await formats.screenshot({
        path: testInfo.outputPath(`collaboration-${theme}-${width}.png`),
      });
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".collaboration-formats")).toBeHidden();
  });
}

test("collaboration inquiry opens only the professional profile and sends no form data", async ({
  page,
  context,
}) => {
  const profileRequests: { method: string; body: string | null }[] = [];
  await context.route(linkedinURL, async (route) => {
    profileRequests.push({
      method: route.request().method(),
      body: route.request().postData(),
    });
    await route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>LinkedIn inquiry</title>",
    });
  });
  await page.goto("./#content");
  expect(profileRequests).toEqual([]);
  await page.getByRole("link", { name: "Discuss a collaboration" }).focus();
  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    page.keyboard.press("Enter"),
  ]);
  await expect(popup).toHaveURL(linkedinURL);
  await expect(popup).toHaveTitle("LinkedIn inquiry");
  expect(await popup.evaluate(() => window.opener === null)).toBe(true);
  expect(profileRequests).toEqual([{ method: "GET", body: null }]);
  await expect(page).toHaveURL(/#content$/);
  await popup.close();
});

const previews = [
  [/The build failed at 2 AM/, "Open on a moment every developer knows"],
  [/carousel with four slides/, "Make one point per slide"],
  [/two linked posts/, "Introduce the tool in the first post"],
  [/a build log on screen/, "Solve one real problem on screen"],
] as const;

test("each collaboration format shows a labelled example and its post idea", async ({
  page,
}) => {
  await page.goto("./#content");
  await expect(page.locator(".collaboration-formats-heading")).toContainText(
    "an imaginary tool",
  );
  const cards = page.locator(".collaboration-format");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [index, [label, idea]] of previews.entries()) {
      const card = cards.nth(index);
      const preview = card.getByRole("img", { name: label });
      await preview.scrollIntoViewIfNeeded();
      await expect(preview).toBeVisible();
      await expect(card.locator("figcaption")).toContainText(
        `Post idea ${idea}`,
      );
      for (const image of await preview.locator("img").all())
        await expect
          .poll(() =>
            image.evaluate((element: HTMLImageElement) => element.naturalWidth),
          )
          .toBeGreaterThan(0);
      const clipped = await preview.evaluate((frame) => {
        const edge = frame.getBoundingClientRect();
        return [
          ...frame.querySelectorAll(
            ".mock-post, .mock-video, .mock-hook, .mock-tag, .mock-subtitle",
          ),
        ]
          .filter((element) => {
            const box = element.getBoundingClientRect();
            return (
              box.top < edge.top ||
              box.bottom > edge.bottom ||
              box.left < edge.left ||
              box.right > edge.right
            );
          })
          .map((element) => element.className);
      });
      expect(clipped).toEqual([]);
    }
  }
});

test("format previews play once, stop within five seconds, and stay still for reduced motion", async ({
  page,
}) => {
  await page.goto("./#content");
  const carousel = page.locator(".format-preview-frame").nth(1);
  const track = carousel.locator(".mock-track");
  await carousel.scrollIntoViewIfNeeded();
  await expect(carousel.locator("[data-playing]")).toHaveCount(1);
  expect(await track.evaluate((element) => element.getAnimations())).toEqual(
    [],
  );

  // Step through the animation directly, so slow machines cannot miss it.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const swipe = await track.evaluate((element) => {
    element.style.animation = "none";
    void element.offsetWidth;
    element.style.animation = "";
    const [animation] = element.getAnimations();
    animation.pause();
    const { endTime, iterations } = animation.effect!.getComputedTiming();
    animation.currentTime = 1500;
    const midway = getComputedStyle(element).transform;
    animation.finish();
    element.dataset.finished = "true";
    return {
      endTime,
      iterations,
      midway,
      after: getComputedStyle(element).transform,
    };
  });
  expect(swipe).toMatchObject({ endTime: 5000, iterations: 1, after: "none" });
  expect(swipe.midway).not.toBe("none");

  const timings = await page
    .locator(".format-preview-frame")
    .evaluateAll((frames) =>
      frames.flatMap((frame) =>
        frame.getAnimations({ subtree: true }).map((animation) => {
          const { endTime, iterations } = animation.effect!.getComputedTiming();
          return Number(endTime) <= 5000 && iterations === 1;
        }),
      ),
    );
  expect(timings).not.toContain(false);

  await expect(async () => {
    await page.mouse.move(0, 0);
    await carousel.hover();
    await expect(track).not.toHaveAttribute("data-finished", "true", {
      timeout: 500,
    });
  }).toPass({ timeout: 20_000 });
});
