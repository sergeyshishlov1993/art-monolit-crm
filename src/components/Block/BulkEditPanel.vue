<script setup lang="ts">
import { computed, useId } from "vue";
import { ChevronDown, ChevronRight, Loader2, Save, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import IconButton from "@/components/base/IconButton.vue";
import type { BulkEdit } from "@/composables/useBulkEdit";

// Отмеченные позиции: добавляются закрытыми, по клику раскрываются все поля. Под изменённым полем — зелёное «Было: …» или красная ошибка.
// only — открыта одна строка: сохраняем и отменяем только её, черновики остальных не трогаем.
const props = defineProps<{ edit: BulkEdit; collapsible?: boolean; only?: string }>();
const emit = defineEmits<{ collapse: [] }>();
const { selected, selectedRows, opened, busy, fields, stateOf, isDirty, hasErrors, track, saveAll, cancel } = props.edit;
const dirty = computed(() => props.edit.dirty.value.filter((r) => !props.only || r.id === props.only));
const savable = computed(() => dirty.value.filter((r) => !hasErrors(r)));

const uid = useId();
const toggle = (id: string) => (opened.value = opened.value.includes(id) ? opened.value.filter((x) => x !== id) : [...opened.value, id]);
</script>

<template>
  <section class="flex flex-col overflow-hidden" :aria-label="$t('Правка позиций')">
    <div class="flex items-center justify-between gap-2 border-b py-2 pr-2 pl-4">
      <IconButton v-if="collapsible" :icon="ChevronRight" :label="$t('Свернуть')" class="bg-secondary border-border -ml-1 border" @click="emit('collapse')" />
      <span class="mr-auto text-sm">{{ $t("Выбрано:") }} <b class="font-semibold tabular-nums">{{ selectedRows.length }}</b></span>
      <Button variant="ghost" size="sm" :disabled="busy" @click="selected = []"><X />{{ $t("Снять все") }}</Button>
    </div>
    <div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <article v-for="row in selectedRows" :key="row.id" class="border-b px-4 py-3">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="focus-visible:ring-ring/50 flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-left outline-none focus-visible:ring-3"
            :aria-expanded="opened.includes(row.id)"
            :aria-controls="`${uid}-${row.id}`"
            @click="toggle(row.id)"
          >
            <ChevronDown class="size-4 shrink-0 transition-transform" :class="!opened.includes(row.id) && '-rotate-90'" />
            <span class="min-w-0">
              <span class="block truncate font-medium">{{ row.name || $t("без названия") }}</span>
              <span class="text-muted-foreground block text-xs tabular-nums">{{ row.length }}×{{ row.width }}×{{ row.thickness }}</span>
            </span>
            <span v-if="hasErrors(row)" class="text-destructive ml-auto shrink-0 text-xs">{{ $t("Есть ошибки") }}</span>
            <span v-else-if="isDirty(row)" class="text-success ml-auto shrink-0 text-xs">{{ $t("Изменено") }}</span>
          </button>
          <IconButton :icon="X" :label="$t('Убрать из блока')" :disabled="busy" @click="selected = selected.filter((id) => id !== row.id)" />
        </div>

        <transition name="fold">
          <div v-if="opened.includes(row.id)" :id="`${uid}-${row.id}`" class="grid">
            <div class="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-2">
              <div v-for="f in fields" :key="f.name" class="flex min-w-0 flex-col gap-1" :class="f.name === 'name' && 'col-span-2'">
                <Label :for="`${uid}-${row.id}-${f.name}`" class="text-muted-foreground text-xs">{{ f.label }}</Label>
                <Input
                  :id="`${uid}-${row.id}-${f.name}`"
                  v-model="row[f.name]"
                  v-numeric="f.name !== 'name'"
                  :inputmode="f.name === 'name' ? 'text' : 'decimal'"
                  :class="stateOf(row, f.name)?.ok && 'border-success'"
                  :aria-invalid="stateOf(row, f.name)?.ok === false || undefined"
                  :aria-describedby="`${uid}-${row.id}-${f.name}-msg`"
                  @focus="track(row)"
                />
                <p
                  :id="`${uid}-${row.id}-${f.name}-msg`"
                  class="text-xs break-words empty:hidden"
                  :class="stateOf(row, f.name)?.ok ? 'text-success' : 'text-destructive'"
                  aria-live="polite"
                >{{ stateOf(row, f.name)?.text }}</p>
              </div>
            </div>
          </div>
        </transition>
      </article>
    </div>

    <footer class="flex flex-wrap items-center justify-end gap-2 border-t px-4 py-3">
      <p v-if="dirty.length > savable.length" class="text-destructive w-full text-xs" aria-live="polite">
        {{ $t("С ошибками: {0}. Эти позиции не сохранятся, пока не исправите.", [dirty.length - savable.length]) }}
      </p>
      <div class="btn-row flex gap-2 sm:contents">
        <Button variant="ghost" size="sm" :disabled="busy || !dirty.length" @click="cancel(dirty)">{{ $t("Отменить") }}</Button>
        <Button size="sm" :disabled="busy || !savable.length" @click="saveAll(dirty)">
          <Loader2 v-if="busy" class="animate-spin" /><Save v-else />{{ $t("Сохранить все ({0})", [savable.length]) }}
        </Button>
      </div>
    </footer>
  </section>
</template>
