<script setup lang="ts">
import { computed } from "vue";
import { orderDates } from "@/utils/orderDates";

// Сроки заказа: готовность и установка, просроченное — красным и словом. empty — что показать без дат.
const props = defineProps<{ order: Parameters<typeof orderDates>[0]; empty?: string }>();
const dates = computed(() => orderDates(props.order));
</script>

<template>
  <div v-if="dates.length || empty">
    <div v-for="d in dates" :key="d.label" :class="d.overdue && 'text-destructive font-medium'">
      {{ d.label }} {{ d.day }}<template v-if="d.overdue"> · {{ $t("просрочено") }}</template>
    </div>
    <template v-if="!dates.length">{{ empty }}</template>
  </div>
</template>
