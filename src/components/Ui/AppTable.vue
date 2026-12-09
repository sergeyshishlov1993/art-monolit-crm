<script setup>
import { ref, watch, onBeforeUnmount } from "vue";
import { useQuasar } from "quasar";
import { pending } from "@/services/loading";

defineOptions({ inheritAttrs: false });

const $q = useQuasar();
const table = ref();
let observer;

// На телефоне строки показываются карточками: подпись поля берём из заголовка колонки.
const setLabels = () => {
  const el = table.value?.$el;
  if (!el) return;
  const heads = [...el.querySelectorAll("thead tr:first-child > th")].map((th) => th.textContent.trim());
  el.querySelectorAll("tbody > tr").forEach((tr) =>
    [...tr.children].forEach((td, i) => {
      const label = td.colSpan > 1 ? "" : heads[i] ?? "";
      if (td.dataset.label !== label) td.dataset.label = label;
    })
  );
};

watch(
  () => $q.screen.xs && table.value,
  (on) => {
    observer?.disconnect();
    if (!on) return;
    setLabels();
    observer = new MutationObserver(setLabels);
    observer.observe(table.value.$el, { childList: true, subtree: true });
  },
  { flush: "post" }
);
onBeforeUnmount(() => observer?.disconnect());
</script>

<!-- q-table со скелетоном при загрузке, пустым состоянием и карточками на телефоне. Все пропсы и слоты пробрасываются. -->
<template>
  <q-table ref="table" v-bind="$attrs" flat :class="{ 'app-table--cards': $q.screen.xs }">
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>
    <template v-if="!$slots['no-data']" #no-data>
      <div v-if="pending" class="full-width column q-gutter-y-sm">
        <q-skeleton v-for="i in 6" :key="i" type="rect" height="28px" />
      </div>
      <div v-else class="full-width column items-center q-py-xl text-muted">
        <q-icon name="inbox" size="40px" class="q-mb-sm" />
        Нет данных
      </div>
    </template>
  </q-table>
</template>

<style>
.app-table--cards thead {
  display: none;
}
.app-table--cards table,
.app-table--cards tbody {
  display: block;
  width: 100%;
}
.app-table--cards tbody > tr {
  display: block;
  height: auto !important;
  margin-bottom: 8px;
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
}
.app-table--cards tbody > tr > td {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  height: auto !important;
  min-height: 34px;
  padding: 4px 0 !important;
  border: none !important;
  text-align: right !important;
  white-space: normal;
}
.app-table--cards tbody > tr > td::before {
  content: attr(data-label);
  position: static;
  width: auto;
  height: auto;
  background: none;
  flex-shrink: 0;
  color: var(--muted);
  font-size: 12px;
  text-align: left;
}
.app-table--cards tbody > tr > td[data-label=""] {
  justify-content: flex-start;
}
.app-table--cards tbody > tr > td[data-label=""]::before {
  display: none;
}
.app-table--cards tbody > tr:hover > td {
  background: transparent;
}
</style>
