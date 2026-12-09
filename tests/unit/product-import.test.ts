import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { packshotScore } from "@/modules/wardrobe/infrastructure/image-ranking";
import { parseProductMetadata } from "@/modules/wardrobe/infrastructure/product-metadata";
import { readImportedProduct } from "@/modules/wardrobe/presentation/imported-product";
import {
  bookmarkletHref,
  bookmarkletSource,
} from "@/modules/wardrobe/presentation/bookmarklet";

async function productShot() {
  return sharp({
    create: { width: 300, height: 400, channels: 3, background: "#f4f4f6" },
  })
    .composite([
      {
        input: await sharp({
          create: {
            width: 150,
            height: 200,
            channels: 3,
            background: "#1c2340",
          },
        })
          .png()
          .toBuffer(),
        top: 100,
        left: 75,
      },
    ])
    .png()
    .toBuffer();
}

async function busyPhoto() {
  const width = 300;
  const height = 400;
  const pixels = Buffer.alloc(width * height * 3);
  let seed = 7;
  for (let index = 0; index < pixels.length; index += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    pixels[index] = seed % 256;
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
}

describe("product import", () => {
  it("scores a product on a plain background above a busy photo", async () => {
    const plain = await packshotScore(await productShot());
    const busy = await packshotScore(await busyPhoto());
    expect(plain).toBeGreaterThan(0.8);
    expect(busy).toBeLessThan(0.5);
  });

  it("reads the material from JSON-LD", () => {
    const html = `<script type="application/ld+json">
      {"@type":"Product","name":"Pull","material":["80% polyester","20% polyamide"]}
    </script>`;
    expect(parseProductMetadata(html, "https://example.com/p").material).toBe(
      "80% polyester, 20% polyamide",
    );
  });

  it("reads what the bookmarklet sends and drops invalid values", () => {
    const payload = {
      name: "  Pull   col rond ",
      material: "80 % polyester, 20 % polyamide",
      priceCents: "free",
      sourceUrl: "javascript:alert(1)",
      photos: [{ url: "https://static.example.com/a.jpg", plain: true }],
    };
    const product = readImportedProduct(
      "#import=" + encodeURIComponent(JSON.stringify(payload)),
    );
    expect(product).toMatchObject({
      name: "Pull col rond",
      material: "80 % polyester, 20 % polyamide",
      photos: [{ url: "https://static.example.com/a.jpg", plain: true }],
    });
    expect(product?.priceCents).toBeUndefined();
    expect(product?.sourceUrl).toBeUndefined();
    expect(readImportedProduct("#other")).toBeNull();
    expect(readImportedProduct("#import=%7Bbroken")).toBeNull();
  });

  it("builds a bookmarklet that is valid JavaScript", () => {
    const source = bookmarkletSource("https://wardrobe.example.com");
    expect(source).toContain('"https://wardrobe.example.com"');
    expect(() => new Function(source)).not.toThrow();
    expect(bookmarkletHref("https://wardrobe.example.com")).toMatch(
      /^javascript:/,
    );
  });
});
