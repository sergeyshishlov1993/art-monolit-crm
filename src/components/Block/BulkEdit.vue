<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useLocalStorage, useMediaQuery } from "@vueuse/core";
import { ChevronLeft, FilePen, Loader2, Save, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import IconButton from "@/components/base/IconButton.vue";
import BulkBar from "@/components/base/BulkBar.vue";
import BulkEditPanel from "@/components/Block/BulkEditPanel.vue";
import type { BulkEdit } from "@/composables/useBulkEdit";

// Массовая правка склада, материалов и прихода. В слоте — таблица; отмеченные позиции раскрываются в блоке справа,
// его можно свернуть в полоску; на узком экране блок открывается поверх по кнопке «Править». Блок и ячейки таблицы правят одни и те же строки.
const props = defineProps<{ edit: BulkEdit }>();
const { selected, opened, selectedRows, busy, dirty, savable, saveAll, cancel, removeSelected } = props.edit;

const wide = useMediaQuery("(min-width: 1280px)");
const inline = computed(() => wide.value && selectedRows.value.length > 0);
const mini = useLocalStorage("bulkPanelMini", false); // выбор один на все таблицы, как у бокового меню
const sheet = ref(false);
// Телефон: нажали на строку — правим только её, после закрытия отметки как были
let before: string[] | null = null;
const only = ref<string>(); // «Сохранить» и «Отменить» в окне не трогают правки других строк
const openRow = (row: { id: string }) => {
  before = selected.value;
  only.value = row.id;
  selected.value = [row.id];
  opened.value = [row.id];
  sheet.value = true;
};
watch(sheet, (open) => {
  if (open || !before) return;
  selected.value = before;
  before = null;
  only.value = undefined;
});
watch([wide, () => selectedRows.value.length], ([isWide, count]) => {
  if (isWide || !count) sheet.value = false;
});
</script>

<template>
  <div
    class="-mx-1 grid overflow-x-clip px-1 transition-[grid-template-columns,column-gap] duration-300 ease-out"
    :class="!wide ? 'grid-cols-1' : !inline ? 'grid-cols-[minmax(0,1fr)_0px] gap-x-0' : mini ? 'grid-cols-[minmax(0,1fr)_48px] gap-x-4' : 'grid-cols-[minmax(0,1fr)_400px] gap-x-6'"
  >
    <div class="min-w-0"><slot :open-row="openRow" /></div>
    <transition name="panel">
      <!-- Рамка растёт вместе с колонкой, блок внутри постоянной ширины: сворачивается в полоску без перескока -->
      <div
        v-if="inline"
        class="sticky top-6 grid min-h-20 min-w-0 self-start overflow-hidden rounded-2xl border transition-[grid-template-rows] duration-300 ease-out"
        :class="mini ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'"
      >
        <div class="min-h-0 min-w-0 overflow-hidden transition-opacity duration-300" :class="mini && 'opacity-0'" :inert="mini">
          <BulkEditPanel :edit="edit" collapsible class="max-h-[calc(100vh-290px)] min-h-[320px] w-[398px]" @collapse="mini = true" />
        </div>
        <section
          class="absolute top-0 left-0 flex w-[46px] flex-col items-center gap-2 py-2 transition-opacity duration-300"
          :class="!mini && 'opacity-0'"
          :inert="!mini"
          :aria-label="$t('Правка позиций')"
        >
          <IconButton :icon="ChevronLeft" :label="$t('Развернуть')" class="bg-secondary border-border border" @click="mini = false" />
          <b class="text-sm font-semibold tabular-nums">{{ selectedRows.length }}</b>
        </section>
      </div>
    </transition>
  </div>

  <!-- Под таблицей, чтобы строки не сдвигались -->
  <div class="sticky bottom-4 z-20 flex flex-col gap-2 empty:hidden">
    <BulkBar :count="selectedRows.length" :busy="busy" @clear="selected = []">
      <Button v-if="!wide" variant="outline" size="sm" @click="sheet = true"><FilePen />{{ $t("Править") }}</Button>
      <Button variant="ghost" size="sm" class="text-destructive hover:text-destructive" :disabled="busy" @click="removeSelected"><Trash2 />{{ $t("Удалить") }}</Button>
    </BulkBar>
    <!-- Правки прямо в таблице; когда блок раскрыт, эти же кнопки — внизу блока -->
    <div v-if="dirty.length && (!inline || mini)" class="bg-popover flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2" role="region" :aria-label="$t('Несохранённые правки')">
      <span class="mr-auto text-sm">{{ $t("Правки ещё не сохранены") }}</span>
      <div class="btn-row flex gap-2 sm:contents">
        <Button variant="ghost" size="sm" :disabled="busy" @click="cancel()">{{ $t("Отменить") }}</Button>
        <Button size="sm" :disabled="busy || !savable.length" @click="saveAll()">
          <Loader2 v-if="busy" class="animate-spin" /><Save v-else />{{ $t("Сохранить все ({0})", [savable.length]) }}
        </Button>
      </div>
    </div>
  </div>

  <Sheet v-if="!wide" v-model:open="sheet">
    <SheetContent side="right" class="w-full gap-0 border-0 p-0 sm:max-w-[440px]">
      <SheetTitle class="p-4 pr-12 text-base font-semibold">{{ $t("Правка позиций") }}</SheetTitle>
      <BulkEditPanel :edit="edit" :only="only" class="min-h-0 flex-1" />
    </SheetContent>
  </Sheet>
</template>
