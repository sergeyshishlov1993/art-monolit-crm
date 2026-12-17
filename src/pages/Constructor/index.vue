<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  useId,
  watch,
} from "vue";
import { onBeforeRouteLeave, useRoute, useRouter } from "vue-router";
import MockupVisualize from "@/components/Block/Mockup/MockupVisualize.vue";
import { toast } from "vue-sonner";
import { useDebounceFn, useEventListener, useInfiniteScroll, useMediaQuery } from "@vueuse/core";
import {
  ChevronDown,
  Compare,
  FileDown,
  Gallery,
  Loader2,
  Minus,
  Plus,
  Redo,
  RefreshCw,
  Save,
  Trash2,
  Undo,
  X,
  ZoomIn,
  ZoomOut,
  ZoomReset,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import IconButton from "@/components/base/IconButton.vue";
import { fetchSiteProducts } from "@/services/mockupVariants";
import { usePreOrders } from "@/stores/PreOrders";
import {
  createDraft,
  deleteDraft,
  deleteDraftPhoto,
  fetchDraft,
  fetchDrafts,
  updateDraft,
  uploadDraftPhoto,
} from "@/services/mockupDrafts";
import type { DraftListItem } from "@/services/mockupDrafts";
import { confirmDelete } from "@/services/confirm";
import {
  FONTS,
  INKS,
  LINE_HEIGHT,
  PHOTO_TONES,
  TEXT_TEMPLATES,
  VARIANT_CATEGORIES,
  downloadBlob,
  featherOf,
  photoImageRect,
  toneFilter,
  loadImage,
  mockupBounds,
  newText,
  renderMockupImage,
  renderMockupPdf,
  siteMockup,
  textAnchor,
} from "@/utils/mockup";
import type {
  Mockup,
  MockupPhoto,
  MockupText,
  SiteProduct,
  VariantCategory,
} from "@/utils/mockup";
import { dateLocale, tr } from "@/i18n";

// Конструктор макета для клиента: берём готовый памятник с сайта, ставим фото и надписи, скачиваем PNG или PDF.
// Работа сама сохраняется в черновик на сервере CRM.
type Point = { x: number; y: number };

// Памятники с сайта: категория, поиск и подгрузка следующей страницы при прокрутке до конца.
const category = ref<VariantCategory>("single");
const search = ref("");
const siteProducts = ref<SiteProduct[]>([]);
const siteLoading = ref(false);
const hasMore = ref(true);
let page = 0;
let request = 0; // ответ на устаревший запрос (сменили категорию или поиск) выбрасываем

async function loadMore() {
  if (siteLoading.value || !hasMore.value) return;
  const id = ++request;
  siteLoading.value = true;
  try {
    const res = await fetchSiteProducts({
      category: category.value,
      search: search.value,
      page: page + 1,
    });
    if (id !== request) return;
    siteProducts.value.push(...res.products);
    hasMore.value = res.hasMore;
    page++;
  } catch (error) {
    if (id !== request) return;
    console.error("Ошибка загрузки каталога сайта:", error);
    toast.error(tr("Не удалось загрузить памятники с сайта"));
    hasMore.value = false;
  } finally {
    if (id === request) siteLoading.value = false;
  }
}

function reloadCatalog() {
  request++;
  siteProducts.value = [];
  siteLoading.value = false;
  hasMore.value = true;
  page = 0;
  loadMore();
}
watch(category, reloadCatalog);
watch(search, useDebounceFn(reloadCatalog, 350));

// Докрутили до конца списка (или он не заполняет колонку) — грузим ещё.
const catalogList = ref<HTMLElement>();
useInfiniteScroll(catalogList, loadMore, {
  distance: 300,
  canLoadMore: () => hasMore.value && section.value === "variants",
});

const section = ref<"variants" | "photo" | "drafts" | "visual">("variants");
// На телефоне блоки идут столбиком: выбрали памятник или черновик — список сворачивается, дальше сразу макет.
const wide = useMediaQuery("(min-width: 1280px)");
const listOpen = ref(true);
const m = ref<Mockup | null>(null);
const product = ref<SiteProduct | null>(null);

// Сменили памятник — надписи и фото переезжают на новый (по доле высоты): так удобно сравнить варианты.
// «Новый макет» — тот же памятник с чистыми заготовками, в новый черновик.
const loadingProduct = ref<string | null>(null);
async function loadProduct(p: SiteProduct, fresh = false) {
  loadingProduct.value = p.id;
  try {
    const next = siteMockup(p, await loadImage(p.imageUrl));
    const old = m.value;
    if (old && !fresh) {
      const k = next.height / old.height;
      for (const item of [...old.texts, ...old.photos]) item.y = Math.round(item.y * k);
      Object.assign(next, { texts: old.texts, photos: old.photos });
    }
    if (fresh) draftId.value = null;
    m.value = next;
    product.value = p;
    selected.value = null;
    listOpen.value = false;
    resetZoom();
  } catch (error) {
    console.error("Ошибка загрузки фото памятника:", error);
    toast.error(tr("Не удалось загрузить фото памятника"));
  } finally {
    loadingProduct.value = null;
  }
}
const newMockup = () =>
  ifClean(async () => {
    await loadProduct(product.value!, true);
    removedKeys.length = 0;
    resetHistory();
  });

// Вид: приближение колесом или кнопками, при приближении макет двигается мышью за пустое место.
const zoom = ref(1);
const center = ref<Point | null>(null); // null — по центру макета
const resetZoom = () => {
  zoom.value = 1;
  center.value = null;
};
const view = computed(() => {
  const b = mockupBounds(m.value!);
  const margin = Math.round(Math.max(b.w, b.h) * 0.08);
  const w = (b.w + margin * 2) / zoom.value;
  const h = (b.h + margin * 2) / zoom.value;
  const c = center.value ?? { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  return { x: c.x - w / 2, y: c.y - h / 2, w, h };
});
const viewBox = computed(() => {
  const v = view.value;
  return `${v.x} ${v.y} ${v.w} ${v.h}`;
});
// Ручки рамки — одного размера на экране при любом приближении.
const coarse = useMediaQuery("(pointer: coarse)"); // палец: ручки крупнее
const handleR = computed(() => Math.max(view.value.w, view.value.h) * (coarse.value ? 0.013 : 0.008));

function zoomBy(k: number, at?: Point) {
  const z = Math.min(8, Math.max(1, zoom.value * k));
  if (z === 1) return resetZoom();
  const v = view.value;
  const c = { x: v.x + v.w / 2, y: v.y + v.h / 2 };
  const p = at ?? c; // точка под курсором остаётся на месте
  const r = zoom.value / z;
  center.value = { x: p.x + (c.x - p.x) * r, y: p.y + (c.y - p.y) * r };
  zoom.value = z;
}
const onWheel = (event: WheelEvent) =>
  zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, toMm(event));

const photoMaskId = useId();

// Выбор и правка
type Selection = { kind: "text" | "photo"; id: string } | null;
const selected = ref<Selection>(null);
const selectedText = computed(() => {
  const sel = selected.value;
  return sel?.kind === "text"
    ? m.value?.texts.find((t) => t.id === sel.id)
    : undefined;
});
const selectedPhoto = computed(() => {
  const sel = selected.value;
  return sel?.kind === "photo"
    ? m.value?.photos.find((p) => p.id === sel.id)
    : undefined;
});

// Рамка надписи — по настоящему размеру текста на макете.
const textEls: Record<string, SVGTextElement> = {};
const textFrame = ref<DOMRect | null>(null);
watch(
  () => selectedText.value && { ...selectedText.value },
  async (t) => {
    await document.fonts.ready;
    textFrame.value = t ? (textEls[t.id]?.getBBox() ?? null) : null;
  },
  { flush: "post" },
);

function removeSelected() {
  const sel = selected.value;
  if (!sel || !m.value) return;
  if (sel.kind === "photo") return selectedPhoto.value && deletePhoto(selectedPhoto.value);
  m.value.texts = m.value.texts.filter((t) => t.id !== sel.id);
  selected.value = null;
}

// Фото из файла показываем по локальной ссылке (blob:) — история «шаг назад» остаётся лёгкой —
// и сразу грузим в хранилище; в черновик пишется ссылка оттуда.
// ponytail: blob-ссылки не освобождаем — живут до закрытия вкладки, это несколько фото.
const localFiles = new Map<string, Blob>();
const uploadState = reactive(new Map<string, { progress: number; error: boolean }>()); // по blob-ссылке
const uploaded = new Map<string, Promise<{ url: string; key: string }>>();

function uploadPhoto(local: string) {
  let task = uploaded.get(local);
  if (task) return task;
  uploadState.set(local, { progress: 0, error: false });
  task = uploadDraftPhoto(localFiles.get(local)!, (share) => {
    const state = uploadState.get(local);
    if (state) state.progress = share;
  }).then(
    (res) => {
      uploadState.delete(local);
      return res;
    },
    (error) => {
      uploaded.delete(local); // следующая попытка загрузит заново
      const state = uploadState.get(local);
      if (state) state.error = true;
      throw error;
    },
  );
  uploaded.set(local, task);
  return task;
}
function startUpload(local: string) {
  uploadPhoto(local).catch((error) => {
    console.error("Ошибка загрузки фото:", error);
    toast.error(tr("Не удалось загрузить фото"));
  });
}

// Удалённое фото пропадает с макета, из истории «шаг назад» и подборки; файл из хранилища — после «Сохранить».
function deletePhoto(p: MockupPhoto) {
  confirmDelete(tr("Удалить фото? Вернуть его будет нельзя."), async () => {
    const without = (mk: Mockup | null) =>
      mk && { ...mk, photos: mk.photos.filter((x) => x.id !== p.id) };
    const strip = (state: string) => JSON.stringify(without(JSON.parse(state)));
    past.splice(0, past.length, ...past.map(strip));
    future.splice(0, future.length, ...future.map(strip));
    current = strip(current);
    compare.value = compare.value.map((c) => without(c)!);
    if (m.value) m.value.photos = m.value.photos.filter((x) => x.id !== p.id);
    if (selected.value?.id === p.id) selected.value = null;
    try {
      const key = localFiles.has(p.url)
        ? (await uploaded.get(p.url))?.key
        : p.url.match(/mockups\/[0-9a-f-]{36}\.[a-z]+$/)?.[0];
      if (key) removedKeys.push(key);
    } catch (error) {
      console.error("Фото не загрузилось, удалять нечего:", error);
    }
  });
}
async function readImage(file: File) {
  const url = URL.createObjectURL(file);
  localFiles.set(url, file);
  const img = await loadImage(url);
  return { url, iw: img.naturalWidth, ih: img.naturalHeight };
}
const imagesOf = (files: FileList | null | undefined) =>
  [...(files ?? [])].filter((f) => f.type.startsWith("image/"));

// Несколько фото за раз встают в ряд по центру точки (по умолчанию — верхняя треть).
async function addPhotos(files: File[], at?: Point) {
  const mk = m.value;
  if (!files.length || !mk) return;
  const images = await Promise.all(files.map(readImage));
  const w = Math.round((mk.width * 0.4) / Math.max(2, images.length));
  const cx = at?.x ?? Math.round(mk.width / 2);
  const photos: MockupPhoto[] = images.map((img, i) => ({
    id: crypto.randomUUID(),
    ...img,
    x: Math.round(cx + (i - (images.length - 1) / 2) * w * 1.1),
    y: at?.y ?? Math.round(mk.height * 0.3),
    w,
    h: Math.round(w * 1.3),
    zoom: 1,
    dx: 0,
    dy: 0,
    shape: "oval",
    tone: "gray",
  }));
  mk.photos.push(...photos);
  selected.value = { kind: "photo", id: photos.at(-1)!.id };
  photos.forEach((p) => startUpload(p.url));
}

function onPhotoInput(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = imagesOf(input.files);
  input.value = "";
  addPhotos(files);
}

async function replacePhoto(event: Event, photo: MockupPhoto | null | undefined) {
  const input = event.target as HTMLInputElement;
  const [file] = imagesOf(input.files);
  input.value = "";
  if (!file || !photo) return;
  // ponytail: прежний файл остаётся в хранилище — его может вернуть «шаг назад»
  Object.assign(photo, await readImage(file), { zoom: 1, dx: 0, dy: 0 });
  startUpload(photo.url);
}

const imageAttrs = (p: MockupPhoto) => {
  const r = photoImageRect(p);
  return { x: r.x, y: r.y, width: r.w, height: r.h };
};

// Кадр: в этом режиме фото тянется внутри рамки, а сама рамка стоит.
const cropMode = ref(false);
watch(selected, () => (cropMode.value = false));

// Фото можно просто перетащить из папки на макет — встанет туда, куда бросили.
function onStageDrop(event: DragEvent) {
  if (m.value) addPhotos(imagesOf(event.dataTransfer?.files), toMm(event));
}

// Холст: экранные координаты → координаты макета через матрицу svg.
const svg = ref<SVGSVGElement>();
const stage = ref<HTMLDivElement>();
let drag: { target: Point; dx: number; dy: number; from: Point } | null = null;
let resize: ((p: Point) => void) | null = null;
let pan: Point | null = null;

function toMm(event: { clientX: number; clientY: number }): Point {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
    svg.value!.getScreenCTM()!.inverse(),
  );
  return { x: Math.round(point.x), y: Math.round(point.y) };
}

function startDrag(event: PointerEvent, sel: Exclude<Selection, null>) {
  if (editing.value) return;
  selected.value = sel;
  const item = (
    sel.kind === "photo" ? m.value!.photos : m.value!.texts
  ).find((x) => x.id === sel.id)!;
  const photo = sel.kind === "photo" ? (item as MockupPhoto) : null;
  const target: Point =
    photo && cropMode.value
      ? {
          get x() {
            return photo.dx;
          },
          set x(v) {
            photo.dx = v;
          },
          get y() {
            return photo.dy;
          },
          set y(v) {
            photo.dy = v;
          },
        }
      : item;
  const p = toMm(event);
  drag = { target, dx: p.x - target.x, dy: p.y - target.y, from: { x: target.x, y: target.y } };
  svg.value!.setPointerCapture(event.pointerId);
}

// Тянем за угол рамки: фото — центр на месте, пропорции как были; надпись — размер шрифта.
function startResize(event: PointerEvent) {
  const photo = selectedPhoto.value;
  const t = selectedText.value;
  const f = textFrame.value;
  if (photo) {
    const ratio = photo.h / photo.w;
    resize = (p) => {
      photo.w = Math.max(20, Math.round(Math.abs(p.x - photo.x) * 2));
      photo.h = Math.round(photo.w * ratio);
    };
  } else if (t && f) {
    const c = { x: f.x + f.width / 2, y: f.y + f.height / 2 };
    const dist = (p: Point) => Math.hypot(p.x - c.x, p.y - c.y);
    const [size0, d0] = [t.size, dist(toMm(event))];
    resize = (p) =>
      (t.size = Math.max(5, Math.round((size0 * dist(p)) / d0)));
  } else return;
  svg.value!.setPointerCapture(event.pointerId);
}

function onStagePointerDown(event: PointerEvent) {
  if (editing.value) return closeEditor();
  selected.value = null;
  if (zoom.value === 1) return;
  pan = toMm(event);
  svg.value!.setPointerCapture(event.pointerId);
}

// Жесты пальцами: два пальца — приближение и сдвиг, двойное касание — приблизить или вернуть целиком.
const fingers = new Map<number, Point>(); // на экране
let pinch: { at: Point; dist: number; zoom: number } | null = null;
let before: Selection = null; // что было выбрано до касания: щипок выбор не меняет
let tap: (Point & { time: number; moved: boolean }) | null = null;
let lastTap: (Point & { time: number }) | null = null;
// Касание: dblclick не нужен (двойное ловим сами), а mousedown после него увёл бы фокус из поля надписи
let byFinger = false;
// Поле открываем по click, он последний: откроем раньше — страница сдвинется, и click нажмёт то, что окажется под пальцем
let tapped: MockupText | null = null;
function onStageClick() {
  if (tapped) editText(tapped);
  tapped = null;
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Пальцем макет не увести за край экрана
function keepInView(c: Point): Point {
  const b = mockupBounds(m.value!);
  const k = (zoom.value - 1) / 2;
  const [w, h] = [view.value.w * k, view.value.h * k];
  const [x, y] = [b.x + b.w / 2, b.y + b.h / 2];
  return { x: Math.min(x + w, Math.max(x - w, c.x)), y: Math.min(y + h, Math.max(y - h, c.y)) };
}

function onFingerDown(event: PointerEvent) {
  byFinger = event.pointerType === "touch";
  tapped = null;
  if (!byFinger) return;
  const point = { x: event.clientX, y: event.clientY };
  fingers.set(event.pointerId, point);
  if (fingers.size === 1) {
    before = selected.value;
    tap = { ...point, time: event.timeStamp, moved: false };
    return;
  }
  event.stopImmediatePropagation(); // второй палец ничего не выбирает и не тянет
  if (fingers.size > 2) return;
  if (drag) Object.assign(drag.target, drag.from);
  endDrag();
  tap = null;
  selected.value = before;
  const [a, b] = [...fingers.values()];
  pinch = { at: toMm(clientOf(middle(a, b))), dist: distance(a, b) || 1, zoom: zoom.value };
}
const clientOf = (p: Point) => ({ clientX: p.x, clientY: p.y });

// Точка макета между пальцами остаётся между ними
function movePinch() {
  const [a, b] = [...fingers.values()];
  zoom.value = Math.min(8, Math.max(1, (pinch!.zoom * distance(a, b)) / pinch!.dist));
  const box = svg.value!.getBoundingClientRect();
  const scale = Math.min(box.width / view.value.w, box.height / view.value.h);
  const p = middle(a, b);
  center.value = keepInView({
    x: pinch!.at.x - (p.x - box.left - box.width / 2) / scale,
    y: pinch!.at.y - (p.y - box.top - box.height / 2) / scale,
  });
}

function onFingerUp(event: PointerEvent) {
  if (!fingers.delete(event.pointerId)) return endDrag();
  if (pinch) {
    if (fingers.size > 1) return;
    pinch = null;
    // один палец остался — им продолжаем двигать
    const [rest] = fingers.values();
    if (rest && zoom.value > 1) pan = toMm(clientOf(rest));
    return;
  }
  endDrag();
  if (event.type !== "pointerup" || !tap || tap.moved || event.timeStamp - tap.time > 300) return void (lastTap = null);
  if (selectedText.value) return void (tapped = selectedText.value);
  if (!lastTap || event.timeStamp - lastTap.time > 350 || distance(lastTap, tap) > 30) {
    lastTap = { x: tap.x, y: tap.y, time: event.timeStamp };
    return;
  }
  lastTap = null;
  if (zoom.value > 1) resetZoom();
  else zoomBy(2.5, toMm(event));
}

function onDrag(event: PointerEvent) {
  if (fingers.has(event.pointerId)) {
    const point = { x: event.clientX, y: event.clientY };
    fingers.set(event.pointerId, point);
    if (pinch) return movePinch();
    // дрожание пальца при касании — не перетаскивание
    if (tap && !tap.moved && distance(tap, point) < 6) return;
    if (tap) tap.moved = true;
  }
  if (!drag && !resize && !pan) return;
  const p = toMm(event);
  resize?.(p);
  if (drag) {
    drag.target.x = p.x - drag.dx;
    drag.target.y = p.y - drag.dy;
  }
  if (pan) {
    // точка, за которую взяли, остаётся под курсором
    const v = view.value;
    center.value = {
      x: v.x + v.w / 2 + pan.x - p.x,
      y: v.y + v.h / 2 + pan.y - p.y,
    };
    if (fingers.size) center.value = keepInView(center.value);
  }
}
const endDrag = () => (drag = resize = pan = null);

// Рамка выбранного с ручками по углам.
const frame = computed(() => {
  const p = selectedPhoto.value;
  if (p) return { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
  const f = textFrame.value;
  return selectedText.value && f && !editing.value
    ? { x: f.x, y: f.y, w: f.width, h: f.height }
    : null;
});
const CORNERS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
] as const;

// Надписи набираются прямо на макете: двойной клик по пустому месту — новая, по надписи — правка.
const editing = ref<string | null>(null);
const editor = ref<HTMLTextAreaElement>();
const editingText = computed(() =>
  m.value?.texts.find((t) => t.id === editing.value),
);
const editorStyle = ref<Record<string, string>>({});

function openEditor(t: MockupText) {
  selected.value = { kind: "text", id: t.id };
  editing.value = t.id;
  const ctm = svg.value!.getScreenCTM()!;
  const at = new DOMPoint(t.x, t.y).matrixTransform(ctm);
  const box = stage.value!.getBoundingClientRect();
  const px = t.size * ctm.a;
  editorStyle.value = {
    left: `${at.x - box.left}px`,
    top: `${at.y - box.top - (px * LINE_HEIGHT) / 2}px`,
    transform: {
      left: "none",
      center: "translateX(-50%)",
      right: "translateX(-100%)",
    }[t.align],
    fontSize: `${px}px`,
    lineHeight: String(LINE_HEIGHT),
    fontFamily: FONTS[t.font].family,
    color: INKS[t.ink].color,
    textAlign: t.align,
  };
  nextTick(() => editor.value?.focus());
}

function closeEditor() {
  const t = editingText.value;
  editing.value = null;
  dropIfEmpty(t);
}
function dropIfEmpty(t: MockupText | null | undefined) {
  if (t && !t.text.trim() && m.value) {
    m.value.texts = m.value.texts.filter((x) => x.id !== t.id);
    if (selected.value?.id === t.id) selected.value = null;
  }
}

// На телефоне буквы на макете мелкие: пишем в крупном поле прямо над ним, надпись меняется сразу.
const field = ref<{ $el: HTMLTextAreaElement } | null>(null);
let typing: MockupText | null = null;
// Клавиатура закрывает пол-экрана, а iPhone сам поле из-под неё не достаёт: поднимаем поле с памятником к верху
const raiseField = () => field.value?.$el.scrollIntoView({ block: "start", behavior: "instant" });
useEventListener(window.visualViewport, "resize", () => {
  if (field.value && document.activeElement === field.value.$el) raiseField();
});
function editText(t: MockupText) {
  if (!coarse.value || wide.value) return openEditor(t);
  selected.value = { kind: "text", id: t.id };
  nextTick(() => {
    typing = t;
    raiseField();
    field.value?.$el.focus({ preventScroll: true });
    field.value?.$el.select(); // печать сразу заменяет заготовку «Фамилия»
  });
}

function addTextAt(p: Point) {
  const t = newText(p);
  m.value!.texts.push(t);
  nextTick(() => editText(t));
}
const onStageDblclick = (event: MouseEvent) => !byFinger && addTextAt(toMm(event));
const onTextDblclick = (t: MockupText) => !byFinger && openEditor(t);
const addTextCenter = () =>
  addTextAt({
    x: Math.round(m.value!.width / 2),
    y: Math.round(m.value!.height / 2),
  });

const setSize = (t: MockupText, size: number) =>
  (t.size = Math.min(300, Math.max(5, Math.round(size))));

// Шаблон надписи встаёт под нижней надписью, по её оси.
function addTemplate(text: string) {
  const mk = m.value!;
  const last = mk.texts.reduce<MockupText | null>(
    (a, t) => (!a || t.y > a.y ? t : a),
    null,
  );
  const t = newText({
    text,
    size: 30,
    x: last?.x ?? mk.width / 2,
    y: last ? Math.round(last.y + last.size * 1.6) : Math.round(mk.height / 2),
  });
  mk.texts.push(t);
  selected.value = { kind: "text", id: t.id };
}

// Центровка: по середине фото памятника; или все надписи — по оси выбранной.
const centerOnPhoto = (item: { x: number; align?: string }) => {
  item.x = m.value!.width / 2;
  if (item.align) item.align = "center";
};
function alignAllTo(t: MockupText) {
  for (const x of m.value!.texts) Object.assign(x, { x: t.x, align: t.align });
}

// Шаг назад / вперёд: снимок макета после каждой паузы в правках (перетаскивание — один шаг).
const past: string[] = [];
const future: string[] = [];
const canUndo = ref(false);
const canRedo = ref(false);
let current = "null";
const syncHistory = () => {
  canUndo.value = past.length > 0;
  canRedo.value = future.length > 0;
};
const snapshot = useDebounceFn(() => {
  const now = JSON.stringify(m.value);
  if (now === current) return;
  past.push(current);
  if (past.length > 100) past.shift();
  future.length = 0;
  current = now;
  syncHistory();
}, 400);
watch(m, snapshot, { deep: true });

function travel(from: string[], to: string[]) {
  const state = from.pop();
  if (state === undefined) return;
  to.push(current);
  current = state;
  m.value = JSON.parse(state);
  selected.value = null;
  editing.value = null;
  syncHistory();
}
// Открыли черновик или начали новый макет — прошлые шаги к нему не относятся.
function resetHistory() {
  past.length = future.length = 0;
  current = JSON.stringify(m.value);
  syncHistory();
}
const undo = () => travel(past, future);
const redo = () => travel(future, past);

// Delete / Backspace убирают выбранное, Ctrl+Z / Ctrl+Shift+Z — шаг назад / вперёд, если не печатаем в поле.
function onKey(event: KeyboardEvent) {
  const typing = (event.target as HTMLElement).closest(
    "input, textarea, select, [contenteditable]",
  );
  const mod = event.metaKey || event.ctrlKey;
  if (!typing && mod && event.code === "KeyZ") {
    event.preventDefault();
    return event.shiftKey ? redo() : undo();
  }
  if (!typing && mod && event.code === "KeyY") {
    event.preventDefault();
    return redo();
  }
  if (
    !typing &&
    selected.value &&
    (event.key === "Delete" || event.key === "Backspace")
  )
    removeSelected();
  if (event.key !== "Escape") return;
  if (editing.value) closeEditor();
  else selected.value = null;
}
onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));

// Экспорт
const exporting = ref<"png" | "pdf" | null>(null);
async function exportAs(kind: "png" | "pdf") {
  if (!m.value) return;
  editing.value = null;
  exporting.value = kind;
  try {
    const blob =
      kind === "png"
        ? await renderMockupImage(m.value)
        : await renderMockupPdf([m.value]);
    downloadBlob(
      blob,
      tr("памятник-{0}.{1}", [new Date().toISOString().slice(0, 10), kind]),
    );
  } catch (error) {
    console.error("Ошибка экспорта макета:", error);
    toast.error(tr("Не удалось собрать файл"));
  } finally {
    exporting.value = null;
  }
}

// Черновик сохраняется кнопкой «Сохранить»; уйти или открыть другой без сохранения — только после подтверждения.
// Новые фото сначала уходят в хранилище, в черновике — ссылки на них.
const draftId = ref<string | null>(null);
const saving = ref(false);
const saveError = ref(false);
const savedAt = ref<Date | null>(null);
const dirty = ref(false);
const removedDrafts = ref<string[]>([]); // отмечены в «Черновиках» на удаление, удалит «Сохранить»
const unsaved = computed(() => dirty.value || removedDrafts.value.length > 0);
let skipDirty = false; // открыли черновик или памятник из заявки — это не правка
const removedKeys: string[] = []; // фото убрали с макета: файлы удаляем после сохранения, в сохранённом они ещё есть

const markClean = () => {
  dirty.value = saveError.value = false;
  savedAt.value = null;
  removedKeys.length = 0;
};
const confirmUnsaved = (run: () => void) =>
  confirmDelete(tr("Есть несохранённые изменения. Продолжить без сохранения?"), run, {
    title: tr("Изменения не сохранены"),
    okLabel: tr("Не сохранять"),
  });
const ifClean = (run: () => void) => (dirty.value ? confirmUnsaved(run) : run());

const draftName = (mk: Mockup) =>
  [mk.texts.find((t) => t.text.trim())?.text.split("\n")[0], mk.product.name]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 255);

async function saveDraft() {
  if (saving.value) return;
  saving.value = true;
  try {
    await deleteRemoved();
  } catch (error) {
    console.error("Ошибка удаления черновика:", error);
    toast.error(tr("Не удалось удалить черновик"));
    saving.value = false;
    return;
  }
  const mk = m.value;
  if (!mk || (!dirty.value && draftId.value)) return void (saving.value = false);
  dirty.value = saveError.value = false; // правка во время сохранения снова отметит макет
  try {
    const data: Mockup = JSON.parse(JSON.stringify(mk));
    for (const p of data.photos) {
      if (localFiles.has(p.url)) p.url = (await uploadPhoto(p.url)).url;
    }
    const draft = { name: draftName(data), data };
    if (draftId.value) await updateDraft(draftId.value, draft);
    else draftId.value = (await createDraft({ ...draft, preOrderId, variant })).id;
    savedAt.value = new Date();
    for (const key of removedKeys.splice(0))
      deleteDraftPhoto(key).catch((error) => console.error("Ошибка удаления фото из хранилища:", error));
  } catch (error) {
    console.error("Ошибка сохранения макета:", error);
    dirty.value = saveError.value = true;
  } finally {
    saving.value = false;
  }
}
watch(
  m,
  () => {
    if (skipDirty) return void (skipDirty = false);
    if (m.value) dirty.value = true;
  },
  { deep: true },
);
const savedLabel = computed(() => {
  if (saving.value) return tr("Сохраняем…");
  if (saveError.value) return tr("Не сохранилось");
  if (unsaved.value) return tr("Не сохранено");
  return savedAt.value
    ? tr("Сохранено {0}", [savedAt.value.toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit" })])
    : "";
});
onBeforeRouteLeave((to) => {
  if (saving.value) return false;
  if (!unsaved.value) return true;
  confirmUnsaved(() => {
    markClean();
    removedDrafts.value = [];
    router.push(to);
  });
  return false;
});
const onUnload = (event: BeforeUnloadEvent) => (unsaved.value || saving.value) && event.preventDefault();
onMounted(() => window.addEventListener("beforeunload", onUnload));
onUnmounted(() => window.removeEventListener("beforeunload", onUnload));

// Список черновиков: свои (у владельца — все), открыть или удалить.
const drafts = ref<DraftListItem[]>([]);
const draftsLoading = ref(false);
async function loadDrafts() {
  draftsLoading.value = true;
  try {
    drafts.value = await fetchDrafts();
  } catch (error) {
    console.error("Ошибка загрузки черновиков:", error);
    toast.error(tr("Не удалось загрузить черновики"));
  } finally {
    draftsLoading.value = false;
  }
}
watch(section, (s) => s === "drafts" && loadDrafts());

// Открыт из просчёта (?preOrderId=): новые макеты привязываются к нему — это предварительный макет для дизайнера.
// ?draft= — сразу открыть этот черновик.
const route = useRoute();
const router = useRouter();
const preOrderId =
  typeof route.query.preOrderId === "string" ? route.query.preOrderId : undefined;
const variant = Number(route.query.variant) || undefined; // к какому варианту просчёта макет
onMounted(async () => {
  if (typeof route.query.draft === "string") return openDraft({ id: route.query.draft });
  // Просчёт из заявки сайта с товаром — этот памятник сразу на холсте.
  if (!preOrderId) return;
  try {
    const product = (await usePreOrders().fetchPreOrder(preOrderId)).siteLeadAttribution?.product;
    if (product && !m.value) {
      skipDirty = true;
      await loadProduct(product);
      skipDirty = !!m.value && skipDirty; // картинка не загрузилась — следующая правка уже настоящая
    }
  } catch (error) {
    console.error("Ошибка загрузки просчёта для макета:", error);
  }
});

async function openDraft(d: { id: string }) {
  try {
    const { id, data } = await fetchDraft(d.id);
    skipDirty = true;
    m.value = data;
    draftId.value = id;
    product.value = {
      id: data.product.id,
      name: data.product.name,
      imageUrl: data.product.url,
    };
    selected.value = null;
    listOpen.value = false;
    resetZoom();
    resetHistory();
    markClean();
  } catch (error) {
    console.error("Ошибка открытия черновика:", error);
    toast.error(tr("Не удалось открыть черновик"));
  }
}

// Черновики, отмеченные на удаление: до «Сохранить» их можно вернуть.
const toggleDraft = (id: string) =>
  (removedDrafts.value = removedDrafts.value.includes(id)
    ? removedDrafts.value.filter((x) => x !== id)
    : [...removedDrafts.value, id]);

// Удалили открытый черновик — вместе с ним удалились его фото, поэтому и холст очищаем:
// иначе «Сохранить» создаст новый черновик со ссылками на удалённые файлы.
async function deleteRemoved() {
  for (const id of [...removedDrafts.value]) {
    await deleteDraft(id);
    removedDrafts.value = removedDrafts.value.filter((x) => x !== id);
    drafts.value = drafts.value.filter((x) => x.id !== id);
    if (draftId.value === id) {
      draftId.value = null;
      m.value = null;
      product.value = null;
      selected.value = null;
      markClean();
      resetHistory();
    }
  }
}

// Подборка для сравнения: до 4 макетов в один PDF.
const compare = ref<Mockup[]>([]);
const addToCompare = () =>
  compare.value.length < 4 &&
  compare.value.push(JSON.parse(JSON.stringify(m.value)));
async function exportCompare() {
  exporting.value = "pdf";
  try {
    downloadBlob(
      await renderMockupPdf(compare.value),
      tr("подборка-{0}.pdf", [new Date().toISOString().slice(0, 10)]),
    );
  } catch (error) {
    console.error("Ошибка экспорта подборки:", error);
    toast.error(tr("Не удалось собрать файл"));
  } finally {
    exporting.value = null;
  }
}

// Плитки выбора и переключатели
const tile = (active: boolean) => [
  "flex min-w-0 flex-col gap-1.5 rounded-xl border p-1.5 text-left text-xs transition-colors",
  active
    ? "border-primary ring-primary/30 ring-2"
    : "hover:border-foreground/30 border-transparent",
];
const tileImage =
  "bg-muted/50 relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg";
const grid = "grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2";
// small — для трёх вариантов в узкой правой панели: «Гравировка» иначе не влезает
const chip = (active: boolean, small = false) => [
  "rounded-lg py-1.5 transition-colors",
  small ? "px-1 text-xs" : "px-3 text-sm",
  active
    ? "bg-background shadow-sm"
    : "text-muted-foreground hover:text-foreground",
];
</script>

<template>
  <div
    class="touch-ui grid grid-cols-1 gap-4 xl:h-[calc(100dvh-8rem)] xl:grid-cols-[320px_minmax(0,1fr)_280px]"
  >
    <!-- Слева: памятники с сайта и фото -->
    <aside class="glass flex min-h-0 flex-col gap-3 rounded-2xl p-3">
      <div
        class="bg-secondary flex gap-1 rounded-xl p-1"
        role="tablist"
        :aria-label="$t('Разделы конструктора')"
      >
        <button
          v-for="(label, key) in {
            variants: 'Памятники',
            photo: 'Фото',
            drafts: 'Черновики',
            visual: 'ИИ-фото',
          }"
          :key="key"
          type="button"
          role="tab"
          :aria-selected="section === key"
          :class="[chip(section === key, true), 'flex-auto whitespace-nowrap']"
          @click="((section = key), (listOpen = true))"
        >
          {{ $td(label) }}
        </button>
      </div>

      <button
        type="button"
        class="text-muted-foreground flex items-center gap-2 px-1 text-left text-sm xl:hidden"
        :aria-expanded="listOpen"
        @click="listOpen = !listOpen"
      >
        <span class="text-foreground min-w-0 flex-1 truncate">{{ m?.product.name }}</span>
        {{ listOpen ? $t("Свернуть") : $t("Развернуть") }}
        <ChevronDown class="size-4 shrink-0 transition-transform duration-300" :class="listOpen && 'rotate-180'" />
      </button>

      <transition name="fold">
      <div v-show="wide || listOpen" class="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)]">
      <!-- Список памятников на телефоне прокручивается внутри себя: без высоты он грузил бы сразу весь каталог -->
      <div
        ref="catalogList"
        class="flex min-h-0 flex-col gap-3 overflow-y-auto"
        :class="section === 'variants' && 'max-xl:max-h-[60dvh]'"
      >
        <template v-if="section === 'variants'">
          <div
            class="flex flex-wrap gap-1"
            role="tablist"
            :aria-label="$t('Категории памятников')"
          >
            <button
              v-for="(label, key) in VARIANT_CATEGORIES"
              :key="key"
              type="button"
              role="tab"
              :aria-selected="category === key"
              class="rounded-full border px-3 py-1 text-xs transition-colors"
              :class="
                category === key
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'hover:border-foreground/30'
              "
              @click="category = key"
            >
              {{ $td(label) }}
            </button>
          </div>
          <Input
            v-model="search"
            type="search"
            :placeholder="$t('Поиск: номер или название')"
            :aria-label="$t('Поиск памятника')"
          />
          <div :class="grid">
            <button
              v-for="p in siteProducts"
              :key="p.id"
              type="button"
              :class="tile(m?.product.id === p.id)"
              :disabled="!!loadingProduct"
              @click="loadProduct(p)"
            >
              <span :class="tileImage"
                ><img
                  :src="p.imageUrl"
                  :alt="p.name"
                  loading="lazy"
                  class="max-h-full max-w-full object-contain" /><Loader2
                  v-if="loadingProduct === p.id"
                  class="absolute size-6"
              /></span>
              <span class="line-clamp-2 leading-tight">{{ p.name }}</span>
            </button>
          </div>
          <p
            v-if="siteLoading"
            class="text-muted-foreground flex items-center gap-2 text-xs"
          >
            <Loader2 class="size-4 shrink-0" />{{ $t("Загружаем памятники с сайта…") }}
          </p>
          <p
            v-else-if="!siteProducts.length"
            class="text-muted-foreground text-xs"
          >
            {{
              search.trim()
                ? $t("В «{0}» ничего не нашлось по «{1}».", [VARIANT_CATEGORIES[category], search.trim()])
                : $t("В категории «{0}» на сайте пока нет памятников.", [VARIANT_CATEGORIES[category]])
            }}
          </p>
        </template>

        <template v-else-if="section === 'drafts'">
          <p
            v-if="draftsLoading"
            class="text-muted-foreground flex items-center gap-2 text-xs"
          >
            <Loader2 class="size-4 shrink-0" />{{ $t("Загружаем черновики…") }}
          </p>
          <p v-else-if="!drafts.length" class="text-muted-foreground text-xs">
            {{ $t("Черновиков пока нет. Макет появится здесь после «Сохранить».") }}
          </p>
          <div
            v-for="d in drafts"
            :key="d.id"
            class="flex items-center gap-1 rounded-xl border p-1.5"
            :class="draftId === d.id ? 'border-primary' : 'border-transparent'"
          >
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center gap-2 text-left disabled:opacity-50"
              :disabled="removedDrafts.includes(d.id)"
              @click="ifClean(() => openDraft(d))"
            >
              <span
                class="bg-muted/50 size-12 shrink-0 overflow-hidden rounded-lg"
                ><img
                  v-if="d.previewUrl"
                  :src="d.previewUrl"
                  alt=""
                  loading="lazy"
                  class="size-full object-contain"
              /></span>
              <span class="min-w-0">
                <span class="block truncate text-sm">{{ d.name }}</span>
                <span v-if="removedDrafts.includes(d.id)" class="text-destructive block text-xs" role="status">{{ $t("Удалится после «Сохранить»") }}</span>
                <span v-else class="text-muted-foreground block truncate text-xs"
                  >{{ d.author ? `${d.author} · ` : ""
                  }}{{
                    new Date(d.updatedAt).toLocaleString(dateLocale, {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  }}</span
                >
              </span>
            </button>
            <IconButton
              :icon="removedDrafts.includes(d.id) ? Undo : Trash2"
              :label="removedDrafts.includes(d.id) ? $t('Вернуть черновик') : $t('Удалить черновик')"
              @click="toggleDraft(d.id)"
            />
          </div>
        </template>

        <template v-else-if="section === 'visual'">
          <MockupVisualize v-if="m" :mockup="m" :pre-order-id="preOrderId" :variant="variant" />
          <p v-else class="text-muted-foreground text-xs">{{ $t("Сначала выберите памятник.") }}</p>
        </template>

        <template v-else>
          <label
            class="bg-muted/40 flex flex-col items-center gap-2 rounded-xl p-6 text-center text-sm"
            :class="m ? 'hover:bg-muted cursor-pointer' : 'opacity-50'"
          >
            <input
              type="file"
              accept="image/*"
              multiple
              class="sr-only"
              :disabled="!m"
              @change="onPhotoInput"
            />
            <Gallery class="text-muted-foreground size-8" />
            {{ $t("Добавить фото") }}
          </label>
          <p class="text-muted-foreground text-xs">
            {{
              m
                ? $t("Можно выбрать несколько или перетащить файлы прямо на макет. Размер — тянуть за угол фото.")
                : $t("Сначала выберите памятник.")
            }}
          </p>
          <!-- Фото макета: статус загрузки и удаление -->
          <div
            v-for="p in m?.photos ?? []"
            :key="p.id"
            class="flex items-center gap-2 rounded-xl border p-1.5"
            :class="selected?.id === p.id ? 'border-primary' : 'border-transparent'"
          >
            <button
              type="button"
              class="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
              @click="selected = { kind: 'photo', id: p.id }"
            >
              <img
                :src="p.url"
                alt=""
                class="bg-muted/50 size-12 shrink-0 rounded-lg object-cover"
              />
              <span
                v-if="uploadState.get(p.url)?.error"
                class="text-destructive"
                >{{ $t("Не загрузилось") }}</span
              >
              <span
                v-else-if="uploadState.get(p.url)"
                class="text-muted-foreground flex items-center gap-1.5"
                ><Loader2 class="size-4 shrink-0" />{{ $t("Загрузка") }}
                {{ Math.round(uploadState.get(p.url)!.progress * 100) }}%</span
              >
              <span v-else class="text-muted-foreground">{{ $t("Загружено") }}</span>
            </button>
            <Button
              v-if="uploadState.get(p.url)?.error"
              variant="outline"
              size="sm"
              @click="startUpload(p.url)"
              >{{ $t("Повторить") }}</Button
            >
            <Button variant="ghost" size="icon-sm" class="text-muted-foreground" as-child>
              <label class="cursor-pointer" :title="$t('Заменить фото')"
                ><input
                  type="file"
                  accept="image/*"
                  class="sr-only"
                  :aria-label="$t('Заменить фото')"
                  @change="replacePhoto($event, p)"
                /><RefreshCw
              /></label>
            </Button>
            <IconButton
              :icon="Trash2"
              :label="$t('Удалить фото')"
              danger
              @click="deletePhoto(p)"
            />
          </div>
        </template>
      </div>
      </div>
      </transition>
    </aside>

    <!-- Центр: макет -->
    <section class="glass flex min-h-[520px] flex-col gap-3 rounded-2xl p-3">
      <div class="flex flex-wrap items-center gap-x-1.5 gap-y-2">
        <Button
          variant="outline"
          size="sm"
          :disabled="!m"
          @click="addTextCenter"
          ><Plus />{{ $t("Надпись") }}</Button
        >
        <Button variant="outline" size="sm" :disabled="!m" as-child>
          <label :class="m ? 'cursor-pointer' : 'pointer-events-none opacity-50'"
            ><input
              type="file"
              accept="image/*"
              multiple
              class="sr-only"
              :disabled="!m"
              @change="onPhotoInput"
            /><Gallery />{{ $t("Фото") }}</label
          >
        </Button>
        <div class="flex items-center">
          <IconButton
            :icon="Undo"
            :label="$t('Шаг назад (Ctrl+Z)')"
            :disabled="!canUndo"
            @click="undo"
          />
          <IconButton
            :icon="Redo"
            :label="$t('Шаг вперёд (Ctrl+Shift+Z)')"
            :disabled="!canRedo"
            @click="redo"
          />
        </div>
        <div class="flex items-center">
          <IconButton
            :icon="ZoomOut"
            :label="$t('Отдалить')"
            :disabled="!m || zoom === 1"
            @click="zoomBy(1 / 1.5)"
          />
          <span class="text-muted-foreground w-10 text-center text-xs"
            >{{ Math.round(zoom * 100) }}%</span
          >
          <IconButton
            :icon="ZoomIn"
            :label="$t('Приблизить')"
            :disabled="!m || zoom === 8"
            @click="zoomBy(1.5)"
          />
          <IconButton
            :icon="ZoomReset"
            :label="$t('Показать целиком')"
            :disabled="!m || zoom === 1"
            @click="resetZoom"
          />
        </div>
        <div class="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          <Button
            v-if="preOrderId"
            variant="ghost"
            size="sm"
            @click="router.back()"
            >← {{ $t("К просчёту") }}</Button
          >
          <span
            class="max-w-22 text-right text-xs leading-tight"
            :class="
              saveError || unsaved ? 'text-destructive' : 'text-muted-foreground'
            "
            aria-live="polite"
            >{{ savedLabel }}</span
          >
          <!-- телефон: Сохранить, PNG и PDF — отдельным рядом внизу -->
          <span class="basis-full max-sm:order-1 sm:hidden" />
          <Button size="sm" class="max-sm:order-1" :disabled="saving || !(unsaved || (m && !draftId))" @click="saveDraft">
            <Loader2 v-if="saving" class="animate-spin" /><Save v-else />{{ $t("Сохранить") }}
          </Button>
          <IconButton
            :icon="RefreshCw"
            :label="$t('Новый макет (в новый черновик)')"
            :disabled="!m"
            @click="newMockup"
          />
          <IconButton
            :icon="Compare"
            :label="$t('В подборку для сравнения (до 4)')"
            :disabled="!m || compare.length >= 4"
            @click="addToCompare"
          />
          <Button
            variant="outline"
            size="sm"
            class="max-sm:order-1"
            :disabled="!m || !!exporting"
            @click="exportAs('png')"
          >
            <Loader2 v-if="exporting === 'png'" class="animate-spin" /><FileDown
              v-else
              class="max-2xl:hidden"
            />PNG
          </Button>
          <Button
            variant="outline"
            size="sm"
            class="max-sm:order-1"
            :disabled="!m || !!exporting"
            @click="exportAs('pdf')"
          >
            <Loader2 v-if="exporting === 'pdf'" class="animate-spin" /><FileDown
              v-else
              class="max-2xl:hidden"
            />PDF
          </Button>
        </div>
      </div>

      <div
        v-if="compare.length"
        class="bg-secondary flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm"
      >
        <span class="text-muted-foreground">{{ $t("Подборка:") }}</span>
        <span
          v-for="(c, i) in compare"
          :key="i"
          class="bg-background flex items-center gap-1 rounded-lg py-0.5 pr-1 pl-2 text-xs"
          >{{ c.product.name
          }}<button
            type="button"
            class="text-muted-foreground hover:text-foreground"
            :aria-label="$t('Убрать из подборки: {0}', [c.product.name])"
            @click="compare.splice(i, 1)"
          >
            <X class="size-4" /></button
        ></span>
        <Button
          size="sm"
          class="ml-auto"
          :disabled="!!exporting"
          @click="exportCompare"
        >
          <Loader2 v-if="exporting === 'pdf'" class="animate-spin" /><FileDown
            v-else
          />{{ $t("PDF подборки") }}
        </Button>
      </div>

      <div
        ref="stage"
        class="bg-muted/40 relative min-h-0 flex-1 overflow-hidden rounded-xl"
        @dragover.prevent
        @drop.prevent="onStageDrop"
      >
        <div
          v-if="!m"
          class="text-muted-foreground absolute inset-0 flex items-center justify-center p-6 text-center text-sm"
        >
          {{ $t("Выберите памятник — его фото станет основой макета.") }}
        </div>
        <svg
          v-else
          ref="svg"
          :viewBox="viewBox"
          class="absolute inset-0 size-full touch-none select-none"
          :class="zoom > 1 && 'cursor-grab'"
          role="img"
          :aria-label="$t('Макет памятника')"
          @wheel.prevent="onWheel"
          @pointermove="onDrag"
          @pointerup="onFingerUp"
          @pointercancel="onFingerUp"
          @pointerdown.capture="onFingerDown"
          @pointerdown="onStagePointerDown"
          @click="onStageClick"
          @mousedown="byFinger && $event.preventDefault()"
          @dblclick="onStageDblclick"
        >
          <defs>
            <template v-for="p in m.photos" :key="p.id">
              <clipPath :id="`${photoMaskId}-c-${p.id}`">
                <ellipse
                  v-if="p.shape === 'oval'"
                  :cx="p.x"
                  :cy="p.y"
                  :rx="p.w / 2"
                  :ry="p.h / 2"
                />
                <rect
                  v-else
                  :x="p.x - p.w / 2"
                  :y="p.y - p.h / 2"
                  :width="p.w"
                  :height="p.h"
                />
              </clipPath>
              <!-- Гравировка: мягкий край — та же форма, размытая -->
              <template v-if="featherOf(p)">
                <filter
                  :id="`${photoMaskId}-f-${p.id}`"
                  x="-50%"
                  y="-50%"
                  width="200%"
                  height="200%"
                >
                  <feGaussianBlur :stdDeviation="featherOf(p)" />
                </filter>
                <mask
                  :id="`${photoMaskId}-m-${p.id}`"
                  maskUnits="userSpaceOnUse"
                  :x="p.x - p.w"
                  :y="p.y - p.h"
                  :width="p.w * 2"
                  :height="p.h * 2"
                >
                  <ellipse
                    v-if="p.shape === 'oval'"
                    :cx="p.x"
                    :cy="p.y"
                    :rx="p.w / 2 - featherOf(p)"
                    :ry="p.h / 2 - featherOf(p)"
                    fill="white"
                    :filter="`url(#${photoMaskId}-f-${p.id})`"
                  />
                  <rect
                    v-else
                    :x="p.x - p.w / 2 + featherOf(p)"
                    :y="p.y - p.h / 2 + featherOf(p)"
                    :width="p.w - featherOf(p) * 2"
                    :height="p.h - featherOf(p) * 2"
                    fill="white"
                    :filter="`url(#${photoMaskId}-f-${p.id})`"
                  />
                </mask>
              </template>
            </template>
          </defs>
          <image
            :href="m.product.url"
            :width="m.width"
            :height="m.height"
            preserveAspectRatio="none"
          />
          <g
            v-for="p in m.photos"
            :key="p.id"
            :clip-path="`url(#${photoMaskId}-c-${p.id})`"
            :class="cropMode && selected?.id === p.id ? 'cursor-grab' : 'cursor-move'"
            :style="p.tone === 'engrave' ? 'mix-blend-mode: screen' : undefined"
            @pointerdown.stop="startDrag($event, { kind: 'photo', id: p.id })"
            @dblclick.stop
          >
            <image
              :href="p.url"
              v-bind="imageAttrs(p)"
              preserveAspectRatio="none"
              :mask="featherOf(p) ? `url(#${photoMaskId}-m-${p.id})` : undefined"
              :style="{ filter: toneFilter(p.tone) }"
            />
          </g>
          <!-- Фото ещё грузится в хранилище — затемнение с процентом -->
          <template v-for="p in m.photos" :key="`up-${p.id}`">
            <g v-if="uploadState.get(p.url)" pointer-events="none">
              <rect
                :x="p.x - p.w / 2"
                :y="p.y - p.h / 2"
                :width="p.w"
                :height="p.h"
                :rx="p.shape === 'oval' ? p.w / 2 : 0"
                :ry="p.shape === 'oval' ? p.h / 2 : 0"
                fill="black"
                fill-opacity="0.5"
              />
              <text
                :x="p.x"
                :y="p.y"
                :font-size="Math.min(p.w, p.h) * 0.16"
                fill="white"
                text-anchor="middle"
                dominant-baseline="middle"
              >
                {{
                  uploadState.get(p.url)!.error
                    ? $t("Ошибка")
                    : `${Math.round(uploadState.get(p.url)!.progress * 100)}%`
                }}
              </text>
            </g>
          </template>
          <text
            v-for="t in m.texts"
            v-show="editing !== t.id"
            :key="t.id"
            :ref="(el) => (textEls[t.id] = el as SVGTextElement)"
            :x="t.x"
            :y="t.y"
            :font-size="t.size"
            :font-family="FONTS[t.font].family"
            :fill="INKS[t.ink].color"
            :text-anchor="textAnchor(t)"
            dominant-baseline="middle"
            class="cursor-move"
            @pointerdown.stop="startDrag($event, { kind: 'text', id: t.id })"
            @dblclick.stop="onTextDblclick(t)"
          >
            <tspan
              v-for="(line, i) in t.text.split('\n')"
              :key="i"
              :x="t.x"
              :dy="i ? t.size * LINE_HEIGHT : 0"
            >
              {{ line || " " }}
            </tspan>
          </text>
          <g v-if="frame">
            <rect
              :x="frame.x"
              :y="frame.y"
              :width="frame.w"
              :height="frame.h"
              fill="none"
              stroke="var(--primary)"
              stroke-dasharray="12 8"
              :stroke-width="handleR / 4"
              pointer-events="none"
            />
            <circle
              v-for="[sx, sy] in CORNERS"
              :key="`${sx}${sy}`"
              :cx="frame.x + sx * frame.w"
              :cy="frame.y + sy * frame.h"
              :r="handleR"
              fill="var(--background)"
              stroke="var(--primary)"
              :stroke-width="handleR / 4"
              :class="sx === sy ? 'cursor-nwse-resize' : 'cursor-nesw-resize'"
              @pointerdown.stop="startResize"
            />
            <!-- Палец толще ручки: ловим его и рядом, снаружи рамки — чтобы надпись можно было взять за середину -->
            <template v-if="coarse">
              <circle
                v-for="[sx, sy] in CORNERS"
                :key="`hit-${sx}${sy}`"
                :cx="frame.x + sx * frame.w + (sx * 2 - 1) * handleR * 3"
                :cy="frame.y + sy * frame.h + (sy * 2 - 1) * handleR * 3"
                :r="handleR * 4.5"
                fill="transparent"
                @pointerdown.stop="startResize"
              />
            </template>
          </g>
        </svg>
        <textarea
          v-if="editingText"
          ref="editor"
          v-model="editingText.text"
          rows="1"
          class="border-primary absolute resize-none overflow-hidden rounded border border-dashed bg-transparent px-1 whitespace-pre outline-none [field-sizing:content]"
          :style="editorStyle"
          :aria-label="$t('Текст надписи')"
          @blur="closeEditor"
          @pointerdown.stop
        />
        <div v-if="coarse && selectedText" class="absolute inset-x-2 top-2 flex items-start gap-2 xl:hidden">
          <Textarea
            ref="field"
            v-model="selectedText.text"
            rows="1"
            class="bg-popover dark:bg-popover min-h-11 flex-1 scroll-mt-3 resize-none shadow-md"
            :aria-label="$t('Текст надписи')"
            @blur="dropIfEmpty(typing)"
          />
          <Button variant="secondary" size="icon" class="bg-popover hover:bg-popover text-destructive shadow-md" :aria-label="$t('Убрать с макета')" @click="removeSelected"
            ><Trash2
          /></Button>
        </div>
        <!-- На телефоне свойства фото ниже макета, поэтому замена и удаление — прямо на нём -->
        <div v-if="selectedPhoto" class="absolute inset-x-2 top-2 flex justify-center gap-2 xl:hidden">
          <Button variant="secondary" size="sm" class="bg-popover hover:bg-popover shadow-md" as-child>
            <label class="cursor-pointer"
              ><input
                type="file"
                accept="image/*"
                class="sr-only"
                @change="replacePhoto($event, selectedPhoto)"
              /><RefreshCw />{{ $t("Заменить") }}</label
            >
          </Button>
          <Button variant="secondary" size="sm" class="bg-popover hover:bg-popover text-destructive shadow-md" @click="removeSelected"
            ><Trash2 />{{ $t("Удалить") }}</Button
          >
        </div>
        <p
          v-if="m"
          class="text-muted-foreground pointer-events-none absolute bottom-2 left-3 text-xs pointer-coarse:hidden"
        >
          {{ $t("Двойной клик — новая надпись, по надписи — правка. Колесо мыши — приближение. Фото можно перетащить на макет. Delete — убрать выбранное, Ctrl+Z — шаг назад.") }}
        </p>
      </div>
    </section>

    <!-- Справа: свойства выбранного -->
    <aside
      class="glass flex min-h-0 flex-col gap-3 overflow-y-auto rounded-2xl p-3 text-sm before:inset-0"
    >
      <template v-if="selectedText">
        <h2 class="font-medium">{{ $t("Надпись") }}</h2>
        <Textarea v-model="selectedText.text" rows="3" :aria-label="$t('Текст')" />
        <Select v-model="selectedText.font">
          <SelectTrigger
            class="w-full"
            :aria-label="$t('Шрифт')"
            :style="{ fontFamily: FONTS[selectedText.font]?.family }"
            ><SelectValue
          /></SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="(f, key) in FONTS"
              :key="key"
              :value="key"
              :style="{ fontFamily: f.family }"
              >{{ f.label }}</SelectItem
            >
          </SelectContent>
        </Select>
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">{{ $t("Размер") }}</span>
          <div class="flex items-center gap-1">
            <IconButton
              :icon="Minus"
              :label="$t('Меньше')"
              @click="setSize(selectedText, selectedText.size - 2)"
            />
            <input
              :value="selectedText.size"
              type="range"
              min="5"
              max="300"
              class="accent-primary min-w-0 flex-1"
              :aria-label="$t('Размер текста')"
              @input="
                setSize(
                  selectedText,
                  Number(($event.target as HTMLInputElement).value),
                )
              "
            />
            <IconButton
              :icon="Plus"
              :label="$t('Больше')"
              @click="setSize(selectedText, selectedText.size + 2)"
            />
            <Input
              :model-value="selectedText.size"
              type="number"
              min="5"
              max="300"
              class="w-16"
              :aria-label="$t('Размер текста числом')"
              @update:model-value="setSize(selectedText, Number($event) || 5)"
            />
          </div>
        </div>
        <div class="grid grid-cols-3 gap-1">
          <button
            v-for="(ink, key) in INKS"
            :key="key"
            type="button"
            class="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs"
            :class="
              selectedText.ink === key ? 'border-primary' : 'border-transparent'
            "
            @click="selectedText.ink = key"
          >
            <span
              class="size-3 rounded-full border"
              :style="{ background: ink.color }"
            />{{ ink.label }}
          </button>
        </div>
        <div
          class="bg-secondary grid grid-cols-3 gap-1 rounded-xl p-1"
          role="tablist"
          :aria-label="$t('Выравнивание')"
        >
          <button
            v-for="(label, key) in {
              left: 'Слева',
              center: 'Центр',
              right: 'Справа',
            }"
            :key="key"
            type="button"
            role="tab"
            :aria-selected="selectedText.align === key"
            :class="chip(selectedText.align === key, true)"
            @click="selectedText.align = key"
          >
            {{ $td(label) }}
          </button>
        </div>
        <div class="grid grid-cols-2 gap-1">
          <Button variant="outline" size="sm" @click="centerOnPhoto(selectedText)"
            >{{ $t("По центру") }}</Button
          >
          <Button variant="outline" size="sm" @click="alignAllTo(selectedText)"
            >{{ $t("Все по этой оси") }}</Button
          >
        </div>
        <p class="text-muted-foreground text-xs">
          {{ $t("Размер можно менять и на макете — тянуть за угол рамки.") }}
        </p>
      </template>

      <template v-else-if="selectedPhoto">
        <h2 class="font-medium">{{ $t("Фото") }}</h2>
        <div class="grid grid-cols-2 gap-2">
          <Label class="flex flex-col items-start gap-1"
            >{{ $t("Ширина") }}<Input
              v-model.number="selectedPhoto.w"
              type="number"
              min="20"
          /></Label>
          <Label class="flex flex-col items-start gap-1"
            >{{ $t("Высота") }}<Input
              v-model.number="selectedPhoto.h"
              type="number"
              min="20"
          /></Label>
        </div>
        <Select v-model="selectedPhoto.shape">
          <SelectTrigger class="w-full" :aria-label="$t('Форма фото')"
            ><SelectValue
          /></SelectTrigger>
          <SelectContent>
            <SelectItem value="oval">{{ $t("Овал") }}</SelectItem>
            <SelectItem value="rect">{{ $t("Прямоугольник") }}</SelectItem>
          </SelectContent>
        </Select>
        <div
          class="bg-secondary grid grid-cols-3 gap-1 rounded-xl p-1"
          role="tablist"
          :aria-label="$t('Вид фото')"
        >
          <button
            v-for="(label, key) in PHOTO_TONES"
            :key="key"
            type="button"
            role="tab"
            :aria-selected="selectedPhoto.tone === key"
            :class="chip(selectedPhoto.tone === key, true)"
            @click="selectedPhoto.tone = key"
          >
            {{ $td(label) }}
          </button>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-muted-foreground text-xs">{{ $t("Кадр внутри рамки") }}</span>
          <input
            v-model.number="selectedPhoto.zoom"
            type="range"
            min="1"
            max="4"
            step="0.05"
            class="accent-primary"
            :aria-label="$t('Приближение фото внутри рамки')"
          />
          <div class="grid grid-cols-2 gap-1">
            <Button
              :variant="cropMode ? 'default' : 'outline'"
              size="sm"
              :aria-pressed="cropMode"
              @click="cropMode = !cropMode"
              >{{ $t("Двигать кадр") }}</Button
            >
            <Button
              variant="outline"
              size="sm"
              @click="Object.assign(selectedPhoto, { zoom: 1, dx: 0, dy: 0 })"
              >{{ $t("Сбросить кадр") }}</Button
            >
          </div>
        </div>
        <Button variant="outline" size="sm" @click="centerOnPhoto(selectedPhoto)"
          >{{ $t("По центру") }}</Button
        >
        <Button variant="outline" size="sm" as-child>
          <label class="cursor-pointer"
            ><input
              type="file"
              accept="image/*"
              class="sr-only"
              @change="replacePhoto($event, selectedPhoto)"
            /><Gallery />{{ $t("Заменить фото") }}</label
          >
        </Button>
        <p class="text-muted-foreground text-xs">
          {{ $t("Размер — тянуть за угол фото на макете. «Двигать кадр» — лицо двигается внутри рамки, рамка стоит.") }}
        </p>
      </template>

      <template v-else-if="m">
        <h2 class="font-medium">{{ $t("Надписи") }}</h2>
        <button
          v-for="t in m.texts"
          :key="t.id"
          type="button"
          class="hover:bg-secondary truncate rounded-lg px-2 py-1.5 text-left"
          :style="{ fontFamily: FONTS[t.font].family }"
          @click="coarse ? editText(t) : (selected = { kind: 'text', id: t.id })"
        >
          {{ t.text || $t("Пустая надпись") }}
        </button>
        <p v-if="!m.texts.length" class="text-muted-foreground text-xs">
          {{ $t("Надписей нет. Добавьте кнопкой «Надпись».") }}
        </p>
        <h2 class="mt-2 font-medium">{{ $t("Шаблоны надписей") }}</h2>
        <div class="flex flex-wrap gap-1">
          <button
            v-for="t in TEXT_TEMPLATES"
            :key="t"
            type="button"
            class="hover:border-foreground/30 rounded-full border px-2.5 py-1 text-left text-xs"
            @click="addTemplate(t)"
          >
            {{ t }}
          </button>
        </div>
        <p class="text-muted-foreground mt-auto text-xs">
          {{ $t("Выберите надпись или фото на макете, чтобы изменить.") }}
        </p>
      </template>

      <Button
        v-if="selected"
        variant="ghost"
        size="sm"
        class="mt-auto self-start"
        @click="removeSelected"
        ><Trash2 />{{
          selected.kind === "photo" ? $t("Удалить фото") : $t("Убрать с макета")
        }}</Button
      >
    </aside>
  </div>
</template>
