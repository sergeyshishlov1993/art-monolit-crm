// Конструктор макета (презентация для клиента): фото готового памятника с сайта, сверху фото и надписи.
// Координаты — в единицах фото памятника (ширина 1000), начало — левый верхний угол фото.
import { jsPDF } from "jspdf";
import { tr } from "@/i18n";

export interface MockupText {
  id: string;
  text: string;
  x: number; // точка привязки по align
  y: number; // центр первой строки
  size: number; // высота шрифта
  font: FontKey;
  ink: InkKey;
  align: "left" | "center" | "right";
}

// Фото человека: рамка (центр x, y и размер w × h) и картинка в ней — заполняет рамку, плюс своё приближение
// и сдвиг лица (dx, dy), чтобы выбрать кадр, не двигая рамку.
export interface MockupPhoto {
  id: string;
  url: string;
  iw: number; // размер исходной картинки, px
  ih: number;
  x: number;
  y: number;
  w: number;
  h: number;
  zoom: number; // ≥ 1
  dx: number;
  dy: number;
  shape: "oval" | "rect";
  tone: PhotoTone;
}

// Гравировка — как выбито на граните: ч/б, контрастнее, тёмное уходит в камень, края мягкие.
export const PHOTO_TONES = {
  color: tr("Цветное"),
  gray: tr("Ч/б"),
  engrave: tr("Гравировка"),
} as const;
export type PhotoTone = keyof typeof PHOTO_TONES;
export const toneFilter = (tone: PhotoTone) =>
  ({
    color: "none",
    gray: "grayscale(1)",
    engrave: "grayscale(1) contrast(1.35) brightness(1.1)",
  })[tone];
export const featherOf = (p: MockupPhoto) =>
  p.tone === "engrave" ? Math.min(p.w, p.h) * 0.06 : 0;

// Где лежит картинка фото в координатах макета.
export function photoImageRect(p: MockupPhoto) {
  const k = Math.max(p.w / p.iw, p.h / p.ih) * p.zoom;
  const w = p.iw * k;
  const h = p.ih * k;
  return { x: p.x + p.dx - w / 2, y: p.y + p.dy - h / 2, w, h };
}

// Готовые надписи в один клик.
export const TEXT_TEMPLATES = [
  "Вічна пам'ять",
  "Світла пам'ять",
  "Пам'ятаємо, любимо, сумуємо",
  "Від рідних та близьких",
  "Спи спокійно, рідна людина",
  "Царство Небесне",
  "Вечная память",
  "Помним, любим, скорбим",
];

// Категории готовых памятников — как на сайте (аксессуары на сайте — это части, а не памятник).
export const VARIANT_CATEGORIES = {
  single: tr("Одинарные"),
  double: tr("Двойные"),
  complex: tr("Комплексы"),
  military: tr("Военные"),
  cross: tr("Кресты"),
} as const;
export type VariantCategory = keyof typeof VARIANT_CATEGORIES;

// Готовый памятник с сайта: его фото становится основой макета.
export interface SiteProduct {
  id: string;
  name: string;
  imageUrl: string;
}

export interface Mockup {
  width: number;
  height: number;
  product: { id: string; url: string; name: string };
  photos: MockupPhoto[];
  texts: MockupText[];
}

export const INKS = {
  white: { label: tr("Белая"), color: "#ece9e2" },
  gold: { label: tr("Золото"), color: "#c9a24a" },
  dark: { label: tr("Тёмная"), color: "#1d1e21" },
} as const;
export type InkKey = keyof typeof INKS;

// Шрифты подключены в index.html (Google Fonts, с кириллицей)
export const FONTS = {
  cormorant: { label: "Cormorant", family: "'Cormorant Garamond', serif" },
  playfair: { label: "Playfair", family: "'Playfair Display', serif" },
  ptSerif: { label: "PT Serif", family: "'PT Serif', serif" },
  lora: { label: "Lora", family: "Lora, serif" },
  montserrat: { label: "Montserrat", family: "Montserrat, sans-serif" },
  oswald: { label: "Oswald", family: "Oswald, sans-serif" },
  marck: { label: "Marck Script", family: "'Marck Script', cursive" },
  caveat: { label: "Caveat", family: "Caveat, cursive" },
} as const;
export type FontKey = keyof typeof FONTS;

export const LINE_HEIGHT = 1.25;
const ANCHOR = { left: "start", center: "middle", right: "end" } as const;
export const textAnchor = (t: MockupText) => ANCHOR[t.align];

export function newText(
  init: Partial<MockupText> & Pick<MockupText, "x" | "y">,
): MockupText {
  return {
    id: crypto.randomUUID(),
    text: "",
    size: 40,
    font: "cormorant",
    ink: "white",
    align: "center",
    ...init,
  };
}

// Макет из фото памятника с сайта: ширина 1000, высота по пропорциям фото, заготовки надписей в нижней трети.
export function siteMockup(
  p: SiteProduct,
  img: { width: number; height: number },
): Mockup {
  const width = 1000;
  const height = Math.round((width * img.height) / img.width);
  const at = (k: number) => ({ x: width / 2, y: Math.round(height * k) });
  return {
    width,
    height,
    product: { id: p.id, url: p.imageUrl, name: p.name },
    photos: [],
    texts: [
      newText({ text: "Прізвище", size: 48, ...at(0.62) }),
      newText({ text: "Ім'я По батькові", size: 34, ...at(0.69) }),
      newText({ text: "01.01.1950 – 01.01.2024", size: 28, ...at(0.75) }),
    ],
  };
}

// Примерная рамка надписи (ширина по числу букв) — чтобы надпись за пределами фото не обрезалась при экспорте.
export function textBox(t: MockupText) {
  const lines = t.text.split("\n");
  const w = Math.max(...lines.map((l) => l.length)) * t.size * 0.6;
  const x =
    t.align === "left" ? t.x : t.align === "right" ? t.x - w : t.x - w / 2;
  return {
    x,
    y: t.y - t.size,
    w,
    h: t.size * (LINE_HEIGHT * (lines.length - 1) + 2),
  };
}

// Рамка макета: фото памятника, надписи и фото.
export function mockupBounds(m: Mockup) {
  const boxes = [
    { x: 0, y: 0, w: m.width, h: m.height },
    ...m.texts.filter((t) => t.text.trim()).map(textBox),
    ...m.photos.map((p) => ({
      x: p.x - p.w / 2,
      y: p.y - p.h / 2,
      w: p.w,
      h: p.h,
    })),
  ];
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
    h: Math.max(...boxes.map((b) => b.y + b.h)) - y,
  };
}

export const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // без CORS у хранилища холст «испачкается» и toBlob упадёт
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(tr("Не удалось загрузить картинку")));
    // Свой адрес для холста: ту же картинку, показанную обычным <img>, браузер держит в кэше без CORS и холсту не отдаёт
    img.src = url.startsWith("http") ? `${url}${url.includes("?") ? "&" : "?"}canvas=1` : url;
  });

// Фото на холсте: картинка с тоном рисуется отдельно, обрезается по рамке (у гравировки — с мягким краем)
// и кладётся на макет; гравировка — «осветлением», чтобы тёмный фон фото ушёл в камень.
function drawPhoto(
  ctx: CanvasRenderingContext2D,
  p: MockupPhoto,
  img: HTMLImageElement,
  scale: number,
) {
  const off = document.createElement("canvas");
  off.width = Math.ceil(p.w * scale);
  off.height = Math.ceil(p.h * scale);
  const o = off.getContext("2d")!;
  o.scale(scale, scale);
  o.translate(p.w / 2 - p.x, p.h / 2 - p.y);
  o.filter = toneFilter(p.tone);
  const r = photoImageRect(p);
  o.drawImage(img, r.x, r.y, r.w, r.h);
  const f = featherOf(p);
  o.filter = f ? `blur(${f * scale}px)` : "none";
  o.globalCompositeOperation = "destination-in";
  o.fillStyle = "#000";
  o.beginPath();
  if (p.shape === "oval")
    o.ellipse(p.x, p.y, p.w / 2 - f, p.h / 2 - f, 0, 0, Math.PI * 2);
  else o.rect(p.x - p.w / 2 + f, p.y - p.h / 2 + f, p.w - f * 2, p.h - f * 2);
  o.fill();
  ctx.save();
  if (p.tone === "engrave") ctx.globalCompositeOperation = "screen";
  ctx.drawImage(off, p.x - p.w / 2, p.y - p.h / 2, p.w, p.h);
  ctx.restore();
}

// Рисует макет на canvas (так шрифты страницы доступны) и отдаёт картинку. caption — подпись внизу.
export async function renderMockupImage(
  m: Mockup,
  { pxPerScale = 2, caption = "", type = "image/png" } = {},
): Promise<Blob> {
  const frame = mockupBounds(m);
  const margin = Math.round(Math.max(frame.w, frame.h) * 0.05);
  const cellW = frame.w + margin * 2;
  const cellH = frame.h + margin * (caption ? 3 : 2);
  const canvas = document.createElement("canvas");
  canvas.width = cellW * pxPerScale;
  canvas.height = cellH * pxPerScale;
  const ctx = canvas.getContext("2d")!;
  await Promise.all(
    m.texts.map((t) =>
      document.fonts.load(`${t.size}px ${FONTS[t.font].family}`, t.text),
    ),
  );
  const urls = new Set([m.product.url, ...m.photos.map((p) => p.url)]);
  const images = new Map(
    await Promise.all(
      [...urls].map(async (url) => [url, await loadImage(url)] as const),
    ),
  );

  ctx.fillStyle = "#f2f2f0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(pxPerScale, pxPerScale);
  if (caption) {
    ctx.fillStyle = "#6f6f6b";
    ctx.font = `${Math.round(margin * 0.45)}px Montserrat, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(caption, cellW / 2, cellH - margin);
  }
  ctx.translate(margin - frame.x, margin - frame.y);
  ctx.drawImage(images.get(m.product.url)!, 0, 0, m.width, m.height);

  for (const p of m.photos) drawPhoto(ctx, p, images.get(p.url)!, pxPerScale);

  ctx.textBaseline = "middle";
  for (const t of m.texts) {
    ctx.fillStyle = INKS[t.ink].color;
    ctx.textAlign = t.align;
    ctx.font = `${t.size}px ${FONTS[t.font].family}`;
    t.text
      .split("\n")
      .forEach((line, j) =>
        ctx.fillText(line, t.x, t.y + j * t.size * LINE_HEIGHT),
      );
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error(tr("Не удалось собрать картинку"))),
      type,
      0.9,
    ),
  );
}

// PDF для клиента: A4 альбомом. Один макет — на весь лист; подборка (до 4) — рядом для сравнения,
// у каждого подпись — название памятника.
export async function renderMockupPdf(mockups: Mockup[]): Promise<Blob> {
  const [pw, ph, pad, gap] = [297, 210, 10, 6];
  const cols = mockups.length === 4 ? 2 : mockups.length;
  const rows = Math.ceil(mockups.length / cols);
  const cellW = (pw - pad * 2 - gap * (cols - 1)) / cols;
  const cellH = (ph - pad * 2 - gap * (rows - 1)) / rows;
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  for (const [i, m] of mockups.entries()) {
    const url = URL.createObjectURL(
      await renderMockupImage(m, {
        pxPerScale: mockups.length > 1 ? 1.2 : 2,
        caption: m.product.name,
        type: "image/jpeg",
      }),
    );
    try {
      const img = await loadImage(url);
      const k = Math.min(cellW / img.width, cellH / img.height);
      const [cx, cy] = [pad + (i % cols) * (cellW + gap), pad + Math.floor(i / cols) * (cellH + gap)];
      pdf.addImage(
        img,
        "JPEG",
        cx + (cellW - img.width * k) / 2,
        cy + (cellH - img.height * k) / 2,
        img.width * k,
        img.height * k,
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return pdf.output("blob");
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), {
    href: url,
    download: fileName,
  }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
