import { describe, expect, it } from "vitest";
import { mockupBounds, newText, photoImageRect, siteMockup } from "./mockup";
import type { MockupPhoto } from "./mockup";

const product = {
  id: "p1",
  name: "Пам`ятник 151",
  imageUrl: "https://x/p.webp",
};

const photo: MockupPhoto = {
  id: "f", url: "", iw: 200, ih: 260, x: 1000, y: 500, w: 200, h: 260,
  zoom: 1, dx: 0, dy: 0, shape: "oval", tone: "gray",
};

describe("памятник с сайта", () => {
  it("фото становится основой макета в его пропорциях, надписи по центру", () => {
    const m = siteMockup(product, { width: 800, height: 1200 });
    expect([m.width, m.height]).toEqual([1000, 1500]);
    expect(m.product).toEqual({ id: "p1", url: "https://x/p.webp", name: "Пам`ятник 151" });
    expect(m.texts.every((t) => t.x === 500 && t.align === "center")).toBe(true);
  });
});

describe("рамка макета", () => {
  it("надпись левее фото расширяет рамку, чтобы попасть в экспорт", () => {
    const m = siteMockup(product, { width: 1000, height: 1000 });
    m.texts = [newText({ text: "Пам'ятаємо", x: -400, y: 500, size: 40, align: "left" })];
    expect(mockupBounds(m).x).toBe(-400);
  });

  it("фото за краем тоже попадает в рамку", () => {
    const m = siteMockup(product, { width: 1000, height: 1000 });
    m.photos = [photo];
    expect(mockupBounds(m)).toMatchObject({ x: 0, w: 1100 });
  });

  it("картинка фото заполняет рамку, приближение и сдвиг кадра — вокруг центра", () => {
    expect(photoImageRect(photo)).toEqual({ x: 900, y: 370, w: 200, h: 260 });
    expect(photoImageRect({ ...photo, iw: 400, zoom: 2, dx: 10 })).toEqual({ x: 610, y: 240, w: 800, h: 520 });
  });
});
