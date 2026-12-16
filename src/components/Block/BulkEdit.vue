<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useLocalStorage, useMediaQuery } from "@vueuse/core";
import { ChevronLeft, ChevronRight, FilePen, Loader2, Save, Trash2 } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import IconButton from "@/components/base/IconButton.vue";
import BulkBar from "@/components/base/BulkBar.vue";
import BulkEditPanel from "@/components/Block/BulkEditPanel.vue";
import type { BulkEdit } from "@/composables/useBulkEdit";

// Массовая правка склада, материалов и прихода. В слоте — таблица; отмеченные позиции раскрываются в блоке справа,
// его можно свернуть в полоску; на узком экране блок открывается поверх по кнопке «Править». Блок и ячейки таблицы правят одни и те же строки.
const props = defineProps<{ edit: BulkEdit }>();
const { selected, selectedRows, busy, dirty, savable, saveAll, cancel, removeSelected } = props.edit;

const wide = useMediaQuery("(min-width: 1280px)");
const inline = computed(() => wide.value && selectedRows.value.length > 0);
const mini = useLocalStorage("bulkPanelMini", false); // выбор один на все таблицы, как у бокового меню
// Свёрнутый блок раскрывается при наведении поверх таблицы и не закрывается, пока в нём правят поле
const hovered = ref(false);
const typing = ref(false);
const onFocusIn = (e: FocusEvent) => (typing.value = e.target instanceof HTMLInputElement);
const onFocusOut = (e: FocusEvent) => {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) typing.value = false;
};
const toggleMini = () => {
  mini.value = !mini.value;
  typing.value = false;
};
const expanded = computed(() => !mini.value || hovered.value || typing.value);
watch(inline, () => (hovered.value = typing.value = false)); // исчез под курсором — mouseleave не придёт
const sheet = ref(false);
watch([wide, () => selectedRows.value.length], ([isWide, count]) => {
  if (isWide || !count) sheet.value = false;
});
</script>

<template>
  <div
    class="grid transition-[grid-template-columns,column-gap] duration-300 ease-out"
    :class="!wide ? 'grid-cols-1' : !inline ? 'grid-cols-[minmax(0,1fr)_0px] gap-x-0' : mini ? 'grid-cols-[minmax(0,1fr)_48px] gap-x-4' : 'grid-cols-[minmax(0,1fr)_400px] gap-x-6'"
  >
    <div class="min-w-0"><slot /></div>
    <transition name="panel">
      <div
        v-if="inline"
        class="sticky top-6 z-30 self-start"
        @mouseenter="hovered = true"
        @mouseleave="hovered = false"
        @focusin="onFocusIn"
        @focusout="onFocusOut"
      >
        <BulkEditPanel
          v-if="expanded"
          :edit="edit"
          :collapse-icon="mini ? ChevronLeft : ChevronRight"
          :collapse-label="mini ? $t('Закрепить') : $t('Свернуть')"
          class="max-h-[calc(100vh-290px)] min-h-[320px] w-[400px] rounded-2xl border"
          :class="mini && 'appear bg-popover absolute top-0 right-0 shadow-2xl'"
          @collapse="toggleMini"
        />
        <section v-else class="flex w-12 flex-col items-center gap-2 rounded-2xl border py-2" :aria-label="$t('Правка позиций')">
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
      <Button variant="ghost" size="sm" :disabled="busy" @click="cancel">{{ $t("Отменить") }}</Button>
      <Button size="sm" :disabled="busy || !savable.length" @click="saveAll">
        <Loader2 v-if="busy" class="animate-spin" /><Save v-else />{{ $t("Сохранить все ({0})", [savable.length]) }}
      </Button>
    </div>
  </div>

  <Sheet v-if="!wide" v-model:open="sheet">
    <SheetContent side="right" class="w-full gap-0 border-0 p-0 sm:max-w-[440px]">
      <SheetTitle class="p-4 pr-12 text-base font-semibold">{{ $t("Правка позиций") }}</SheetTitle>
      <BulkEditPanel :edit="edit" class="min-h-0 flex-1" />
    </SheetContent>
  </Sheet>
</template>
