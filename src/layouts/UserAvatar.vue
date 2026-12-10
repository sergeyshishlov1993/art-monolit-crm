<script setup lang="ts">
import { avatarStyle, initial } from "@/pages/TableOrders/avatar";

// Кружок с первой буквой имени; online — зелёная точка, как в референсе
defineProps<{ name?: string | null; online?: boolean }>();
</script>

<template>
  <span
    class="relative grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white/10"
    :style="avatarStyle(name)"
  >
    {{ initial(name) }}
    <span v-if="online" class="bg-success ring-card absolute right-0 bottom-0 size-3 rounded-full ring-2" aria-hidden="true" />
  </span>
</template>
