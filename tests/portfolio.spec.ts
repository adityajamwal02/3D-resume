import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PNG } from "pngjs";
import topmate from "../src/data/topmate.json" with { type: "json" };
import linkedin from "../src/data/linkedin.json" with { type: "json" };

function pixelDifference(before: Buffer, after: Buffer) {
  const first = PNG.sync.read(before);
  const second = PNG.sync.read(after);
  expect([first.width, first.height]).toEqual([second.width, second.height]);
  let difference = 0;
  for (let index = 0; index < first.data.length; index++)
    difference += Math.abs(first.data[index] - second.data[index]);
  return difference / first.data.length;
}

test("Microsoft experience uses the updated resume wording", async ({
  page,
}, testInfo) => {
  const bullets = [
    "Developing Azure Resource Mover v2 to move Azure resources across regions via intelligent discovery, execution and co-pilot integrations.",
    "Architected smart load balancer system to provision OpenAI model endpoints to distribute scale for intelligent workflows. Designed and coded CRUD APIs for move applications",
    "Planned end-to-end Observability-as-code telemetric system for synthetic logs, metrics and monitors for backend service and infrastructure supporting alerts, dashboard views, mapped KQL queries and incident management (IcM) routing.",
    "Implementing UI/ UX blades for post-MVP and automation scripts to support deployment testing on-go.",
  ];
  const microsoft = page.locator(".job").filter({
    has: page.getByRole("heading", {
      name: "Microsoft Software Engineer",
      exact: true,
    }),
  });
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("./#experience");
      await page.evaluate(() => document.fonts.ready);
      await expect(microsoft.locator("li")).toHaveText(bullets);
      await expect(microsoft.locator(".job-date")).toHaveText(
        "FEB 2026 — PRESENT",
      );
      await expect(microsoft.locator(".tags > span")).toHaveText([
        ".NET",
        "Azure",
        "Cloud management",
        "Agentic AI",
        "REST APIs",
      ]);
      expect(
        await microsoft
          .locator(".job-body")
          .evaluate((element) => element.scrollWidth <= element.clientWidth),
      ).toBe(true);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await microsoft.screenshot({
        path: testInfo.outputPath(`microsoft-${theme}-${width}.png`),
      });
    }
  }
  await page.emulateMedia({ media: "print" });
  await expect(microsoft).toBeVisible();
  await expect(microsoft.locator("li")).toHaveText(bullets);
});

for (const year of [2026, 2027, 2030]) {
  test(`footer copyright uses the visitor's current year ${year}`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(`${year}-06-15T12:00:00Z`));
    await page.goto("./");
    await expect(page.locator(".site-footer")).toContainText(
      `© ${year} Aditya Jamwal`,
    );
  });
}

test("Core engineering lists JavaScript in both screen and print views", async ({
  page,
}) => {
  const skills = [
    "C++",
    "Python",
    "Data structures",
    "Algorithms",
    "Problem solving",
    "Software development",
    "JavaScript",
  ];
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("./#expertise");
      const panel = page.locator(".skill-panel");
      await expect(panel.getByRole("heading")).toHaveText(
        "The fundamentals come first.",
      );
      await expect(panel.locator(".skill-list > span")).toHaveText(skills);
      await expect(panel).not.toContainText("HTML & CSS");
      await page.getByRole("button", { name: "02 Cloud & platforms" }).click();
      await expect(panel).toContainText("Azure");
      await page.getByRole("button", { name: "01 Core engineering" }).click();
      await expect(panel.locator(".skill-list > span")).toHaveText(skills);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
  await page.emulateMedia({ media: "print" });
  const printed = page.locator(".print-skills > div").first();
  await expect(printed).toBeVisible();
  await expect(printed).toContainText(skills.join(" · "));
  await expect(printed).not.toContainText("HTML & CSS");
});

test("portfolio content, navigation, skill filters, and professional links", async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("./");
  await expect(page).toHaveTitle("Aditya Jamwal | Overview");
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page
      .locator("body")
      .evaluate((element) => getComputedStyle(element).fontFamily),
  ).toContain("Google Sans");
  expect(
    await page.evaluate(() => document.fonts.check('16px "Google Sans"')),
  ).toBe(true);
  await expect(page.locator(".dynamic-island .brand-mark")).toHaveCount(0);
  await expect(page.locator(".brand-mark")).toHaveCount(1);
  for (const logo of await page.locator(".brand-mark").all()) {
    await expect
      .poll(() =>
        logo.evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  await expect(page.locator(".job")).toHaveCount(3);
  await expect(page.locator(".company-logo")).toHaveCount(3);
  for (const logo of await page.locator(".company-logo").all()) {
    await expect
      .poll(() =>
        logo.evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    const bounds = await logo.boundingBox();
    expect(bounds!.height).toBe(32);
    expect(bounds!.width).toBeLessThanOrEqual(56);
  }
  const cisco = page.locator(".job").filter({
    has: page.getByRole("heading", {
      name: "Cisco Software Engineer",
      exact: true,
    }),
  });
  await expect(cisco).toHaveCount(1);
  await expect(cisco.locator("li")).toHaveCount(6);
  await expect(cisco).toContainText("FEB – JUN 2024 · AUG 2024 – JAN 2026");
  await expect(cisco).toContainText("37%");
  await expect(cisco).toContainText("25% less time");
  await expect(
    page.getByRole("heading", {
      name: "Cisco Software Engineer Intern",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Explore engineering work" }).click();
  await expect(page).toHaveURL(/#experience$/);
  await expect(
    page.getByRole("heading", {
      name: "Microsoft Software Engineer",
      exact: true,
    }),
  ).toBeInViewport();
  await page.getByRole("button", { name: "02 Cloud & platforms" }).click();
  await expect(page.locator(".skill-panel")).toContainText("Azure");
  await page.getByRole("button", { name: "03 AI & development" }).click();
  await expect(page.locator(".skill-panel")).toContainText("Agentic AI");
  await expect(
    page
      .locator(".hero-actions")
      .getByRole("link", { name: "Connect on LinkedIn", exact: true }),
  ).toHaveAttribute("href", "https://www.linkedin.com/in/adityajamwal02/");
  await expect(
    page.getByRole("link", { name: "GitHub", exact: true }),
  ).toHaveAttribute("href", "https://github.com/adityajamwal02");
  await expect(page.locator('a[href^="mailto:"], a[download]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: /resume|print/i })).toHaveCount(
    0,
  );
  expect(await page.locator("body").innerHTML()).not.toContain("@gmail.com");
  const brokenAnchors = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href")!)
        .filter((href) => !document.querySelector(href)),
    );
  expect(brokenAnchors).toEqual([]);
  const restrictedWebGL =
    browserName === "firefox" &&
    errors.some((error) =>
      error.includes(
        "AllowWebgl2:false restricts context creation on this system.",
      ),
    );
  if (restrictedWebGL)
    await expect(page.locator(".scene-fallback")).toBeVisible();
  expect(
    errors.filter(
      (error) =>
        !(
          restrictedWebGL &&
          (error.includes(
            "AllowWebgl2:false restricts context creation on this system.",
          ) ||
            error ===
              "THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.")
        ),
    ),
  ).toEqual([]);
});

test("engineer and mentor introduction keeps both paths reachable", async ({
  page,
}) => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 667, height: 375 },
    { width: 768, height: 1024 },
    { width: 1440, height: 1000 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("./");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".hero-description")).toContainText(
      "Software Engineer at Microsoft",
    );
    await expect(page.locator(".hero-description")).toContainText(
      "distributed systems",
    );
    await expect(page.locator(".hero-mentorship")).toContainText(
      "mentor students and engineers",
    );
    const engineering = page
      .locator(".hero-actions")
      .getByRole("link", { name: "Explore engineering work" });
    await expect(engineering).toHaveAttribute("href", "#experience");
    await expect(
      page
        .locator(".hero-actions")
        .getByRole("link", { name: "Connect on LinkedIn" }),
    ).toHaveAttribute("href", "https://www.linkedin.com/in/adityajamwal02/");
    if (viewport.width <= 700) {
      const layout = await page.evaluate(() => ({
        copy: document.querySelector(".hero-copy")!.getBoundingClientRect()
          .bottom,
        scene: document.querySelector(".systems-scene")!.getBoundingClientRect()
          .top,
      }));
      expect(layout.copy).toBeLessThanOrEqual(layout.scene);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await engineering.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#experience$/);
    await page
      .locator(".hero-footer")
      .getByRole("link", { name: /explore mentorship/i })
      .click();
    await expect(page).toHaveURL(/#mentorship$/);
    await expect(page.locator("#mentorship-title")).toBeInViewport();
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`mentorship decision guide is clear and responsive in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    const sessions = [
      {
        name: "1:1 Mentorship",
        goal: "Build a plan for your growth",
        id: "1828897",
      },
      {
        name: "Career Guidance",
        goal: "Choose your next direction",
        id: "1552849",
      },
      {
        name: "Resume Review",
        goal: "Make your resume tell your story",
        id: "1552120",
      },
      {
        name: "Mock Interview (DSA)",
        goal: "Practice before the real interview",
        id: "1553022",
      },
    ];
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("./");
      const guide = page.getByRole("region", {
        name: "Which session is right for you?",
      });
      await guide.scrollIntoViewIfNeeded();
      await expect(guide.locator(".mentorship-service")).toHaveCount(4);
      for (const session of sessions) {
        const card = guide.locator(".mentorship-service").filter({
          has: page.getByRole("heading", { name: session.name, exact: true }),
        });
        await expect(card).toContainText(session.goal);
        await expect(card.locator("dt")).toHaveText([
          "What to bring",
          "What to take away",
        ]);
        for (const detail of await card.locator("dd").all()) {
          expect((await detail.innerText()).length).toBeGreaterThan(30);
        }
        await expect(card).toHaveAttribute(
          "href",
          `https://topmate.io/adityajamwal/${session.id}`,
        );
        await expect(card).toHaveAttribute("target", "_blank");
        await expect(card).toHaveAttribute("rel", "noreferrer");
        await card.focus();
        await expect(card).toBeFocused();
        const bounds = await card.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(0);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      }
      await expect(guide).toContainText(
        "Current pricing, availability, and booking details are on Topmate",
      );
      await expect(guide).toContainText("not placement or referral guarantees");
      const accessibility = await new AxeBuilder({ page })
        .include(".mentorship-guide")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(accessibility.violations).toEqual([]);
      await guide.screenshot({
        path: testInfo.outputPath(`guide-${theme}-${width}.png`),
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".mentorship-guide")).toBeHidden();
  });
}

test("Topmate mentorship links and mobile navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Mentorship", exact: true })
    .click();
  await expect(page).toHaveURL(/#mentorship$/);
  await expect(page.locator("#mentorship-title")).toBeInViewport();
  await page.locator(".mentor-portrait").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page
        .locator(".mentor-portrait")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(
    page.getByRole("button", { name: "Open menu", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Book 1:1 mentorship", exact: true }),
  ).toHaveAttribute("href", "https://topmate.io/adityajamwal/1828897");
  const destinations = await page
    .locator(".mentorship-service")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(destinations).toEqual([
    "https://topmate.io/adityajamwal/1828897",
    "https://topmate.io/adityajamwal/1552849",
    "https://topmate.io/adityajamwal/1552120",
    "https://topmate.io/adityajamwal/1553022",
  ]);
  await expect(
    page.getByRole("link", { name: "Send a priority DM" }),
  ).toHaveAttribute("href", "https://topmate.io/adityajamwal/1551326/pay");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#mentorship")).toBeHidden();
});

for (const theme of ["light", "dark"] as const) {
  test(`career timeline follows reading position in ${theme} mode`, async ({
    page,
  }) => {
    await page.emulateMedia({
      colorScheme: theme,
      reducedMotion: "no-preference",
    });
    await page.goto("./#experience");
    const timeline = page.locator(".timeline");
    const scale = () =>
      timeline.evaluate(
        (el) => new DOMMatrix(getComputedStyle(el, "::before").transform).d,
      );
    await timeline.evaluate((el) =>
      el.scrollIntoView({ block: "start", behavior: "instant" }),
    );
    await expect.poll(scale).toBeLessThan(0.7);
    await page
      .locator("#work")
      .evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await expect.poll(scale).toBe(1);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(scale).toBe(1);
    await expect(page.locator(".skill-list")).toHaveCSS(
      "animation-name",
      "none",
    );
  });

  test(`prep package hit areas and depth respect motion in ${theme} mode`, async ({
    page,
    context,
  }) => {
    await page.emulateMedia({
      colorScheme: theme,
      reducedMotion: "no-preference",
    });
    await page.goto("./#mentorship");
    const cards = page.locator(".prep-package");
    await context.route("https://topmate.io/**", (route) =>
      route.fulfill({ body: "Package" }),
    );
    for (const [i, price, oldPrice] of [
      [0, "₹2,899", "₹3,696"],
      [1, "₹3,999", "₹5,495"],
    ] as const) {
      const card = cards.nth(i);
      await expect(card.locator(".prep-package-price strong")).toContainText(
        price,
      );
      await expect(card.locator(".prep-package-price s")).toHaveText(oldPrice);
      await card.hover();
      const scale = (index: number) =>
        cards
          .nth(index)
          .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
      await expect.poll(() => scale(i)).toBeGreaterThan(1);
      await expect.poll(() => scale(1 - i)).toBeLessThan(1);
      const href = await card.getByRole("link").getAttribute("href");
      const popup = page.waitForEvent("popup");
      await card.click({ position: { x: 16, y: 16 } });
      const destination = await popup;
      await expect(destination).toHaveURL(href!);
      await destination.close();
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await cards.first().hover();
    for (const card of await cards.all())
      await expect(card).toHaveCSS("transform", "none");
  });

  test(`prep packages follow testimonials and reflow in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("./#mentorship");
    const region = page.locator("#mentorship .testimonials + .prep-packages");
    const cards = region.getByRole("article");
    await expect(
      region.getByRole("heading", { name: "Focused 1:1 preparation packages" }),
    ).toBeVisible();
    for (const [i, id] of ["1866899", "1828890"].entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole("link")).toHaveAttribute(
        "href",
        `https://topmate.io/adityajamwal/${id}`,
      );
      await expect(card.getByRole("listitem")).toHaveCount(i + 3);
      await expect(card.getByRole("listitem").first()).toHaveCSS(
        "text-align",
        "left",
      );
      await expect(card.locator("li > svg[aria-hidden=true]")).toHaveCount(
        i + 3,
      );
      await expect(card.locator(".prep-package-price")).toHaveCSS(
        "text-align",
        "center",
      );
      await expect(
        card.getByText("The Art of Salary Negotiation"),
      ).toBeVisible();
    }
    await expect(
      cards.nth(1).getByText(/Mock Interview \(DSA\)/),
    ).toBeVisible();
    for (const width of [1440, 768, 320]) {
      await page.setViewportSize({ width, height: 980 });
      await region.scrollIntoViewIfNeeded();
      const [a, b] = await cards.evaluateAll((nodes) =>
        nodes.map((n) => n.getBoundingClientRect().toJSON()),
      );
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(width);
      if (width === 320) expect(b.top).toBeGreaterThan(a.bottom);
      else expect(b.top).toBe(a.top);
      for (const card of await cards.all()) {
        const guide = card.locator(".prep-package-guide");
        await expect(guide).toHaveCSS("text-align", "left");
        const arrow = await guide
          .locator("svg[aria-hidden=true]")
          .boundingBox();
        const first = await card.locator("li svg").first().boundingBox();
        const price = await card.locator(".prep-package-price").boundingBox();
        const bounds = await card.boundingBox();
        expect(arrow!.x).toBeCloseTo(first!.x, 0);
        expect(price!.x + price!.width / 2).toBeCloseTo(
          bounds!.x + bounds!.width / 2,
          0,
        );
      }
      await region.screenshot({
        path: testInfo.outputPath(`packages-${width}.png`),
      });
    }
  });

  test(`testimonials align within mentorship in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [1440, 768, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("./");
      await page.evaluate(() => document.fonts.ready);
      const region = page.getByRole("region", {
        name: "Testimonials",
        exact: true,
      });
      await region.scrollIntoViewIfNeeded();
      await expect(page.locator("#mentorship .testimonials")).toHaveCount(1);
      await expect(region.locator(".testimonial-card")).toHaveCount(3);
      await expect(region.locator(".testimonial-author")).toHaveText([
        "Anushka Bhardwaj",
        "SHAIK NASHEERA",
        "Aditya Pratap Singh",
      ]);
      await expect(region.locator(".testimonial-card time")).toHaveText([
        "22nd Aug, 2026",
        "11th Jul, 2026",
        "30th May, 2026",
      ]);
      expect(
        await region
          .locator(".testimonial-card time")
          .evaluateAll((elements) =>
            elements.map((element) => element.getAttribute("datetime")),
          ),
      ).toEqual(["2026-08-22", "2026-07-11", "2026-05-30"]);
      await expect(region.locator(".testimonial-summary")).toContainText(
        `${topmate.ratings} ratings`,
      );
      await expect(region.locator(".testimonial-summary")).toContainText(
        `${topmate.bookings} bookings`,
      );
      await expect(region.locator(".testimonial-summary")).toContainText(
        `${topmate.testimonials} testimonials`,
      );
      await expect(
        region.getByLabel(`${topmate.rating} out of 5 stars`),
      ).toBeVisible();
      await expect(region.locator(".testimonial-highlights li")).toHaveText(
        topmate.feedback.map((item) => `${item.count} ${item.label}`),
      );
      await expect(
        region.locator(".testimonial-freshness time"),
      ).toHaveAttribute("datetime", topmate.fetchedAt);
      await expect(region.locator(".testimonial-freshness")).toContainText(
        "Refreshes every 3 days",
      );
      await expect(region.locator("blockquote").nth(0)).toContainText(
        "I highly recommend a session with Aditya",
      );
      await expect(region.locator("blockquote").nth(1)).toContainText(
        "Truly grateful for the time and advice.",
      );
      await expect(region.locator("blockquote").nth(2)).toContainText(
        "I truly appreciate the guidance and insights shared during the call.",
      );
      await expect(
        region.getByRole("link", { name: "Reviews on Topmate" }),
      ).toHaveAttribute("href", "https://topmate.io/adityajamwal");
      expect(
        await region.evaluate((element) =>
          element.previousElementSibling?.classList.contains(
            "mentorship-footer",
          ),
        ),
      ).toBe(true);
      const cards = await region
        .locator(".testimonial-card")
        .evaluateAll((elements) =>
          elements.map((element) => {
            const bounds = element.getBoundingClientRect();
            const caption = element
              .querySelector("figcaption")!
              .getBoundingClientRect();
            const quote = element
              .querySelector("blockquote")!
              .getBoundingClientRect();
            return {
              top: bounds.top,
              left: bounds.left,
              right: bounds.right,
              bottom: bounds.bottom,
              caption: caption.top,
              quoteBottom: quote.bottom,
            };
          }),
        );
      for (const card of cards) {
        expect(card.left).toBeGreaterThanOrEqual(0);
        expect(card.right).toBeLessThanOrEqual(width);
        expect(card.quoteBottom).toBeLessThanOrEqual(card.caption);
      }
      if (width === 1440) {
        expect(
          Math.max(...cards.map((card) => card.top)) -
            Math.min(...cards.map((card) => card.top)),
        ).toBeLessThan(1);
        expect(
          Math.max(...cards.map((card) => card.caption)) -
            Math.min(...cards.map((card) => card.caption)),
        ).toBeLessThan(1);
        expect(cards[1].left - cards[0].right).toBeGreaterThanOrEqual(19);
      } else {
        expect(cards[1].top - cards[0].bottom).toBeGreaterThanOrEqual(19);
        expect(cards[2].top - cards[1].bottom).toBeGreaterThanOrEqual(19);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const accessibility = await new AxeBuilder({ page })
        .include(".testimonials")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(accessibility.violations).toEqual([]);
      await region.screenshot({
        path: testInfo.outputPath(`testimonials-${theme}-${width}.png`),
      });
      await page
        .getByRole("button", { name: "Open menu", exact: true })
        .click();
      const navigation = page.getByRole("navigation", {
        name: "Main navigation",
      });
      await expect(navigation.getByRole("link")).toHaveCount(6);
      await expect(
        navigation.getByRole("link", { name: /testimonials/i }),
      ).toHaveCount(0);
      await page.keyboard.press("Escape");
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".testimonials")).toBeHidden();
  });
}

for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 1920, height: 1080 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 375, height: 667 },
  { width: 320, height: 740 },
]) {
  test(`responsive layout and nonblank canvas at ${viewport.width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto("./");
    await expect(page.locator(".scene-ready canvas")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewport);
    const screenshot = await page.locator("canvas").screenshot();
    const pixels = PNG.sync.read(screenshot);
    let bright = 0;
    for (let pixel = 0; pixel < pixels.data.length; pixel += 4) {
      if (pixels.data[pixel + 1] > 70 && pixels.data[pixel + 3] > 0) bright++;
    }
    expect(bright / (pixels.width * pixels.height)).toBeGreaterThan(0.01);
    const portrait = page.locator("#mentorship img");
    await portrait.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        portrait.evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`portfolio-${viewport.width}.png`),
      fullPage: true,
    });
    const overlap = await page.evaluate(() => {
      const content = document
        .querySelector(".hero-actions")!
        .getBoundingClientRect();
      const controls = document
        .querySelector(".scene-controls")!
        .getBoundingClientRect();
      return (
        content.left < controls.right &&
        content.right > controls.left &&
        content.top < controls.bottom &&
        content.bottom > controls.top
      );
    });
    expect(overlap).toBe(false);
  });
}

test("each named system has its own formation, caption, and working controls", async ({
  page,
}) => {
  await page.goto("./");
  const canvas = page.locator("canvas");
  await expect(
    page.getByRole("button", { name: "Play animation" }),
  ).toBeVisible();
  await expect(page.locator(".layer-selector button")).toHaveText([
    "Azure Resource Mover",
    "Cisco NVM Exporter",
    "OpenAI Endpoint LB",
  ]);
  await expect(
    page.getByRole("button", { name: /Assemble|Explode|Reset view/ }),
  ).toHaveCount(0);
  const caption = page.locator('.scene-caption[data-active="true"]');
  await expect(caption).toContainText("from one region to another");
  const mover = await canvas.screenshot();
  await page.getByRole("button", { name: "Cisco NVM Exporter" }).click();
  await expect(caption).toContainText("stream to Splunk");
  const exporter = await canvas.screenshot();
  expect(pixelDifference(mover, exporter)).toBeGreaterThan(1);
  await page.getByRole("button", { name: "OpenAI Endpoint LB" }).click();
  await expect(caption).toContainText("OpenAI model endpoints");
  const balancer = await canvas.screenshot();
  expect(pixelDifference(exporter, balancer)).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Rotate right", exact: true }).click();
  const paused = await canvas.screenshot();
  expect(pixelDifference(balancer, paused)).toBeGreaterThan(0.1);
  // Allow subpixel compositing noise without accepting visible scene movement.
  expect(pixelDifference(paused, await canvas.screenshot())).toBeLessThan(0.01);
  await page.getByRole("button", { name: "Play animation" }).click();
  await expect
    .poll(async () => pixelDifference(paused, await canvas.screenshot()))
    .toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "Pause animation" }).click();
});

test("systems cycle until one is chosen, without moving the page", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  await expect(page.locator(".scene-ready")).toBeVisible();
  const top = () =>
    page
      .locator(".impact-strip")
      .evaluate((element) => element.getBoundingClientRect().top + scrollY);
  const initialTop = await top();
  const pressed = page.locator('.layer-selector [aria-pressed="true"]');
  await expect(pressed).toHaveText("Azure Resource Mover");
  await expect(pressed).toHaveText("Cisco NVM Exporter", { timeout: 20000 });
  expect(await top()).toBe(initialTop);
  await page.getByRole("button", { name: "OpenAI Endpoint LB" }).click();
  await page.waitForTimeout(12000);
  await expect(pressed).toHaveText("OpenAI Endpoint LB");
});

test("hero introduction and scene panel never overlap between phone and desktop", async ({
  page,
}) => {
  await page.goto("./");
  for (const width of [320, 701, 768, 960, 961, 1008, 1024, 1100, 1101, 1240]) {
    await page.setViewportSize({ width, height: 700 });
    const overlaps = await page.evaluate(() => {
      const panel = document
        .querySelector(".scene-interface")!
        .getBoundingClientRect();
      return [...document.querySelectorAll(".hero-copy p, .hero-copy a")].some(
        (element) => {
          const box = element.getBoundingClientRect();
          return (
            box.left < panel.right &&
            box.right > panel.left &&
            box.top < panel.bottom &&
            box.bottom > panel.top
          );
        },
      );
    });
    expect(overlaps, `${width}px`).toBe(false);
    const clipped = await page.evaluate(() => {
      const hero = document.querySelector(".hero")!.getBoundingClientRect();
      const edge = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect();
      return (
        edge(".hero-footer").bottom > hero.bottom + 1 ||
        edge(".hero-topline").top < hero.top ||
        edge(".scene-interface").bottom > edge(".hero-footer").top
      );
    });
    expect(clipped, `${width}px`).toBe(false);
    if (width > 960) await expect(page.locator("canvas")).toBeInViewport();
  }
});

test("sculpture cursor interaction and ambient motion honor pause", async ({
  page,
}) => {
  test.slow();
  await page.goto("./");
  const canvas = page.locator("canvas");
  await expect(
    page.getByRole("button", { name: "Play animation" }),
  ).toBeVisible();
  const still = await canvas.screenshot();
  await page.mouse.move(1200, 260);
  expect(pixelDifference(still, await canvas.screenshot())).toBeLessThan(1);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(
    page.getByRole("button", { name: "Pause animation" }),
  ).toBeVisible();
  await expect(page.locator(".hero")).toHaveAttribute("data-motion", "running");
  expect(
    await page
      .locator(".hero")
      .evaluate(
        (element) => getComputedStyle(element, "::before").animationPlayState,
      ),
  ).toBe("running");
  await page.mouse.move(200, 600);
  const moving = await canvas.screenshot();
  await page.mouse.move(1200, 220);
  await expect
    .poll(async () => pixelDifference(moving, await canvas.screenshot()), {
      // Without a GPU, one screenshot of the moving scene can take 10 seconds.
      timeout: 60_000,
    })
    .toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "Pause animation" }).click();
  expect(
    await page
      .locator(".hero")
      .evaluate(
        (element) => getComputedStyle(element, "::before").animationPlayState,
      ),
  ).toBe("paused");
  await page.mouse.move(1200, 260);
  const frozen = await canvas.screenshot();
  await page.mouse.move(100, 400);
  expect(pixelDifference(frozen, await canvas.screenshot())).toBeLessThan(1);
});

test("mobile menu, keyboard navigation, and accessible controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(
    page.getByRole("button", { name: "Close menu" }),
  ).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Contact" })
    .click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.getByRole("navigation")).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Get in touch." }),
  ).toBeInViewport();
});

test("theme follows system preference and remembers an explicit choice", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const toggle = page.getByRole("button", { name: "Switch to light mode" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(
    await page.evaluate(() => localStorage.getItem("portfolio-theme")),
  ).toBe("light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#f4f7f6",
  );
  const second = await context.newPage();
  await second.goto("./");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(second.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await second.close();
});

test("theme toggle works when local storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    Storage.prototype.setItem = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("WebGL failure leaves content and discipline selection available", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      type: string,
      ...args: unknown[]
    ) {
      if (type.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("./");
  await expect(page.locator(".scene-fallback")).toBeVisible();
  await expect(page.locator(".job")).toHaveCount(3);
  await page.getByRole("button", { name: "Cisco NVM Exporter" }).click();
  await expect(
    page.locator('.scene-caption[data-active="true"]'),
  ).toContainText("stream to Splunk");
});

test("dynamic island tracks sections and exposes quick actions", async ({
  page,
}) => {
  await page.goto("./");
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Expertise" })
    .click();
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Expertise" }),
  ).toHaveAttribute("aria-current", "location");
  expect(
    await page
      .locator(".dynamic-island")
      .evaluate((element) =>
        Number(
          (element as HTMLElement).style.getPropertyValue("--reading-progress"),
        ),
      ),
  ).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(
    page
      .locator(".island-shortcuts")
      .getByRole("link", { name: "LinkedIn", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".island-actions").getByRole("link", { name: "GitHub" }),
  ).toHaveAttribute("href", "https://github.com/adityajamwal02");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(
    await page
      .locator("html")
      .evaluate((element) => getComputedStyle(element).scrollBehavior),
  ).toBe("smooth");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator("html")
      .evaluate((element) => getComputedStyle(element).scrollBehavior),
  ).toBe("auto");
});

test("desktop and mobile WCAG accessibility checks", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("./");
    await expect(page.locator(".scene-ready")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map(({ id, nodes }) => ({
        id,
        nodes: nodes.map(({ target, failureSummary }) => ({
          target,
          failureSummary,
        })),
      })),
    ).toEqual([]);
  }
});

test("short-screen menus stay reachable without overlapping shortcuts", async ({
  page,
}) => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 667, height: 375 },
    { width: 844, height: 390 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("./");
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    const header = await page.locator(".dynamic-island").boundingBox();
    expect(header!.y + header!.height).toBeLessThanOrEqual(viewport.height);
    const overlap = await page.evaluate(() => {
      const navigation = document
        .querySelector(".navigation")!
        .getBoundingClientRect();
      const shortcuts = document
        .querySelector(".island-actions")!
        .getBoundingClientRect();
      const identity = document
        .querySelector(".island-identity")!
        .getBoundingClientRect();
      return (
        navigation.bottom > identity.top && navigation.top < shortcuts.bottom
      );
    });
    expect(overlap).toBe(false);
    await page
      .locator(".island-shortcuts")
      .getByRole("link", { name: "LinkedIn", exact: true })
      .scrollIntoViewIfNeeded();
    await expect(
      page
        .locator(".island-shortcuts")
        .getByRole("link", { name: "LinkedIn", exact: true }),
    ).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Open menu", exact: true }),
    ).toBeFocused();
  }
});

test("cross-browser navigation, assets, and expanded-menu accessibility", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  page.on("requestfailed", (request) =>
    errors.push(`${request.failure()?.errorText} ${request.url()}`),
  );
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    const response = await page.goto("./");
    expect([200, 304]).toContain(response?.status());
    await page.evaluate(() => document.fonts.ready);
    for (const id of [
      "experience",
      "work",
      "expertise",
      "mentorship",
      "content",
      "contact",
    ]) {
      const navigation = page.getByRole("navigation", {
        name: "Main navigation",
      });
      if (!(await navigation.isVisible()))
        await page
          .getByRole("button", { name: "Open menu", exact: true })
          .click();
      await navigation.locator(`a[href="#${id}"]`).click();
      await expect(page.locator(`#${id} h2`)).toBeInViewport();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await page.locator(".mentor-portrait").scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        page
          .locator(".mentor-portrait")
          .evaluate((image) => (image as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
    await page.getByRole("button", { name: "03 AI & development" }).click();
    await expect(page.locator(".skill-panel")).toContainText("Agentic AI");
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((violation) => ({
        id: violation.id,
        targets: violation.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
    await page.keyboard.press("Escape");
    await page
      .getByRole("link", { name: "Back to top", exact: true })
      .first()
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  }
  expect(errors).toEqual([]);
});

test("contact invitation provides direct links without email delivery", async ({
  page,
}) => {
  const deliveryRequests: string[] = [];
  page.on("request", (request) => {
    if (/emailjs|contact-config/.test(request.url()))
      deliveryRequests.push(request.url());
  });
  await page.goto("./");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await expect(
    page.locator("#contact form, #contact input, #contact textarea"),
  ).toHaveCount(0);
  await expect(
    page.locator("#contact").getByRole("link", { name: "Connect on LinkedIn" }),
  ).toHaveAttribute("href", "https://www.linkedin.com/in/adityajamwal02/");
  await page.getByRole("button", { name: "Career guidance" }).click();
  await expect(
    page.getByRole("link", { name: "Book a conversation" }),
  ).toHaveAttribute("href", "https://topmate.io/adityajamwal");
  expect(await page.locator("body").innerHTML()).not.toMatch(
    /@gmail\.com|mailto:|EmailJS/,
  );
  expect(deliveryRequests).toEqual([]);
});

test("contact picker matches the main button to what the visitor wants", async ({
  page,
}, testInfo) => {
  await page.goto("./#contact");
  const picker = page.locator(".contact-picker");
  const topics = picker.getByRole("group", { name: "What's on your mind?" });
  const main = picker.locator(".contact-primary:visible");
  const linkedinURL = "https://www.linkedin.com/in/adityajamwal02/";
  const choices = [
    [
      "An engineering role or challenge",
      "Connect on LinkedIn",
      linkedinURL,
      false,
    ],
    ["A brand collaboration", "Discuss it on LinkedIn", linkedinURL, true],
    [
      "Career guidance",
      "Book a conversation",
      "https://topmate.io/adityajamwal",
      false,
    ],
  ] as const;
  await expect(topics.getByRole("button")).toHaveText(
    choices.map(([name]) => name),
  );
  await expect(topics.getByRole("button").first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const heights = new Set<number>();
    for (const [name, action, href, hasFormats] of choices) {
      const topic = topics.getByRole("button", { name });
      await topic.focus();
      await page.keyboard.press("Enter");
      await expect(topic).toBeFocused();
      await expect(topics.locator('[aria-pressed="true"]')).toHaveText(name);
      await expect(main).toHaveText(action);
      await expect(main).toHaveAttribute("href", href);
      await expect(main).toHaveAttribute("target", "_blank");
      await expect(
        picker.getByRole("link", { name: "See post formats" }),
      ).toHaveCount(hasFormats ? 1 : 0);
      expect(
        await picker.evaluate(
          (element) =>
            element.scrollWidth <= element.clientWidth &&
            document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      heights.add(
        await picker.evaluate((element) =>
          Math.round(element.getBoundingClientRect().height),
        ),
      );
    }
    expect(heights.size, "switching options must not move the page").toBe(1);
    const accessibility = await new AxeBuilder({ page })
      .include("#contact")
      .analyze();
    expect(accessibility.violations).toEqual([]);
    await page
      .locator("#contact")
      .screenshot({ path: testInfo.outputPath(`contact-${width}.png`) });
  }
  await topics.getByRole("button", { name: "A brand collaboration" }).click();
  await picker.getByRole("link", { name: "See post formats" }).click();
  await expect(page.locator("#collaboration-formats-title")).toBeInViewport();
});

test("arriving at Contact shows every option and the main button", async ({
  page,
}) => {
  for (const [width, height] of [
    [390, 844],
    [430, 932],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("about:blank");
    await page.goto("./#contact");
    await page.evaluate(() => document.fonts.ready);
    for (const topic of await page.locator(".contact-topics button").all())
      await expect(topic).toBeInViewport({ ratio: 1 });
    await expect(
      page.locator(".contact-picker .contact-primary:visible"),
    ).toBeInViewport({ ratio: 1 });
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme} theme is accessible and responsive`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("./");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.evaluate(() => document.fonts.ready);
      if (
        testInfo.project.use.browserName !== "firefox" &&
        testInfo.project.use.browserName !== "webkit"
      ) {
        const canvas = page.locator(".scene-ready canvas");
        await expect(canvas).toBeVisible();
        const initial = await canvas.screenshot();
        const pixels = PNG.sync.read(initial);
        let visiblePixels = 0;
        for (let offset = 0; offset < pixels.data.length; offset += 4) {
          if (pixels.data[offset + 3] > 0 && pixels.data[offset + 1] > 70)
            visiblePixels++;
        }
        expect(visiblePixels / (pixels.width * pixels.height)).toBeGreaterThan(
          0.01,
        );
        if (width === 1440) {
          await page
            .getByRole("button", { name: "Rotate right", exact: true })
            .click();
          await expect
            .poll(async () => (await canvas.screenshot()).equals(initial))
            .toBe(false);
        }
      }
      await page.screenshot({
        path: testInfo.outputPath(`${theme}-hero-${width}.png`),
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        results.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target, failureSummary }) => ({
            target,
            failureSummary,
          })),
        })),
      ).toEqual([]);
      await page
        .getByRole("button", { name: "Open menu", exact: true })
        .click();
      const expanded = await new AxeBuilder({ page })
        .include(".dynamic-island")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(expanded.violations).toEqual([]);
      await page.keyboard.press("Escape");
      // On phones the picker is taller than the space below a centered title.
      await page
        .locator(width > 900 ? "#contact-title" : ".contact-picker")
        .scrollIntoViewIfNeeded();
      await page.screenshot({
        path: testInfo.outputPath(`${theme}-contact-${width}.png`),
      });
      await expect(
        page
          .locator("#contact")
          .getByRole("link", { name: "Connect on LinkedIn" }),
      ).toBeInViewport();
    }
  });
}

test("failed 3D download leaves resume and mentorship available", async ({
  page,
}) => {
  await page.route(/createSculptureScene.*\.js/, (route) => route.abort());
  await page.goto("./");
  await expect(page.locator(".scene-fallback")).toBeVisible();
  await expect(page.locator(".job")).toHaveCount(3);
  await page.getByRole("link", { name: "Explore engineering work" }).click();
  await expect(page.locator("#experience-title")).toBeInViewport();
  await expect(
    page.getByRole("link", { name: "Book 1:1 mentorship", exact: true }),
  ).toHaveAttribute("href", "https://topmate.io/adityajamwal/1828897");
  await expect(
    page.locator("#content .creator-followers .count-up-visual"),
  ).toHaveText(
    `${(Math.floor(linkedin.followers / 100) * 100).toLocaleString("en-US")}+`,
  );
  await expect(
    page.locator("#content").getByRole("link", { name: "Connect on LinkedIn" }),
  ).toHaveAttribute("href", "https://www.linkedin.com/in/adityajamwal02/");
});
