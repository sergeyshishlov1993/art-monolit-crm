<script setup lang="ts">
import { Skeleton } from "@/components/ui/skeleton";

// Скелетон, пока грузится заказ/просчёт. view — страница просмотра (шапка + вкладки + таблица)
defineProps<{ view?: boolean }>();
</script>

<template>
  <div v-if="view" class="appear flex flex-col gap-5" aria-busy="true" :aria-label="$t('Загрузка заказа')">
    <div class="flex flex-col gap-2 border-b pb-[18px]">
      <Skeleton class="h-6 w-56" />
      <Skeleton class="h-4 w-36" />
    </div>
    <div class="bg-muted flex flex-col gap-4 rounded-[18px] border p-5 sm:p-6">
      <Skeleton class="h-11 w-full max-w-[640px] rounded-xl" />
      <Skeleton class="h-10 w-full rounded-xl" />
      <Skeleton v-for="i in 4" :key="i" class="h-9 w-full" />
    </div>
  </div>

  <div v-else class="appear grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]" aria-busy="true" :aria-label="$t('Загрузка заказа')">
    <div class="flex min-w-0 flex-col gap-5">
      <div class="bg-muted flex flex-col gap-4 rounded-[18px] border p-5 sm:p-6">
        <div class="flex items-center gap-3"><Skeleton class="size-9 rounded-lg" /><Skeleton class="h-4 w-40" /></div>
        <Skeleton class="h-10 w-full rounded-lg" />
      </div>
      <div class="bg-muted flex flex-col gap-4 rounded-[18px] border p-5 sm:p-6">
        <Skeleton class="h-11 w-full max-w-[560px] rounded-xl" />
        <Skeleton class="h-10 w-full rounded-xl" />
        <Skeleton v-for="i in 3" :key="i" class="h-9 w-full" />
      </div>
      <div class="bg-muted flex flex-col gap-4 rounded-[18px] border p-5 sm:p-6">
        <div class="flex items-center gap-3"><Skeleton class="size-9 rounded-lg" /><Skeleton class="h-4 w-32" /></div>
        <div class="grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="i in 5" :key="i" class="flex flex-col gap-2">
            <Skeleton class="h-3.5 w-24" />
            <Skeleton class="h-10 w-full rounded-lg" />
          </div>
          <div class="flex flex-col gap-2 sm:col-span-2 lg:col-span-3">
            <Skeleton class="h-3.5 w-24" />
            <Skeleton class="h-24 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
    <div class="bg-muted flex flex-col gap-4 rounded-[18px] border p-5 sm:p-6">
      <div class="flex items-center gap-3"><Skeleton class="size-9 rounded-lg" /><Skeleton class="h-4 w-20" /></div>
      <Skeleton v-for="i in 3" :key="i" class="h-5 w-full" />
      <Skeleton class="h-8 w-40 self-end" />
      <Skeleton v-for="i in 3" :key="`b${i}`" class="h-10 w-full rounded-lg" />
    </div>
  </div>
</template>
