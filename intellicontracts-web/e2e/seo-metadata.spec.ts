import { test, expect } from "@playwright/test";

test.describe("SEO, Metadata & Protocol Specifications", () => {
  test("landing page renders canonical tag, meta description, title template, and og:image", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/IntelliContracts/i);

    const metaDescription = page.locator('meta[name="description"]');
    await expect(metaDescription).toHaveAttribute(
      "content",
      /Verifiable digital agreements|Contratos digitales|Protege tu código/i,
    );

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", /https?:\/\/.+/);

    const ogTitle = page.locator('meta[property="og:title"]');
    await expect(ogTitle).toHaveAttribute("content", /IntelliContracts/i);

    const ogImage = page.locator('meta[property="og:image"]');
    await expect(ogImage).toHaveAttribute("content", /opengraph-image/i);
  });

  test("verification portal page renders dedicated title and canonical tag", async ({
    page,
  }) => {
    await page.goto("/verify");

    await expect(page).toHaveTitle(
      /Contract Verifier|Verificador de Contratos|Public Contract Verification/i,
    );

    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", /\/verify/);
  });

  test("robots.txt is served with sitemap and crawl rules", async ({
    request,
  }) => {
    const response = await request.get("/robots.txt");
    expect(response.ok()).toBe(true);

    const text = await response.text();
    expect(text).toMatch(/User-[Aa]gent:\s*\*/);
    expect(text).toContain("Allow: /");
    expect(text).toContain("Disallow: /contracts/");
    expect(text).toContain("sitemap.xml");
  });

  test("sitemap.xml is served with canonical routes", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);

    const text = await response.text();
    expect(text).toContain("<urlset");
    expect(text).toContain("/verify</loc>");
    expect(text).toContain("/login</loc>");
  });

  test("llms.txt context file is publicly accessible", async ({
    request,
  }) => {
    const resLlms = await request.get("/llms.txt");
    expect(resLlms.ok()).toBe(true);
    const textLlms = await resLlms.text();
    expect(textLlms).toContain("# IntelliContracts");
    expect(textLlms).toContain("RFC 8785 JSON Canonicalization");
  });
});
