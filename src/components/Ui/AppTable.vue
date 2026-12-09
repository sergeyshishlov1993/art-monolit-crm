<script setup lang="ts">
import { pending } from "@/services/loading";
import type { QTableProps } from "quasar";

// в шаблоне $attrs приводится к QTableProps: это пропсы q-table от страниц (rows передают все)

defineOptions({ inheritAttrs: false });
</script>

<!-- q-table со скелетоном при загрузке и пустым состоянием. Все пропсы и слоты пробрасываются. -->
<template>
  <q-table v-bind="($attrs as unknown as QTableProps)" flat>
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
