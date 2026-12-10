import { onUnmounted, ref, watch } from "vue";

// Лоадер без мигания: включается сразу, а гаснет не раньше чем через minMs после включения
// (быстрый ответ не мелькает заглушкой) и только после того, как страница дорисовала пришедшие данные.
export function useSmoothLoading(source: () => boolean, minMs = 350) {
  const shown = ref(source());
  let startedAt = shown.value ? Date.now() : 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(source, (on) => {
    clearTimeout(timer);
    if (on) {
      if (!shown.value) startedAt = Date.now();
      shown.value = true;
      return;
    }
    timer = setTimeout(() => (shown.value = false), Math.max(0, minMs - (Date.now() - startedAt)));
  });
  onUnmounted(() => clearTimeout(timer));
  return shown;
}
