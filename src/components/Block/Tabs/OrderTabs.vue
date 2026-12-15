<script setup lang="ts">
import type { Component } from "vue";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Candle, Gallery, Hammer, Layers, MapPoint, Palette, Settings, User } from "@/lib/icons";
import Carving from "~icons/solar/pen-2-bold-duotone";
import Mockup from "~icons/solar/ruler-cross-pen-bold-duotone";
import Preliminary from "~icons/solar/gallery-edit-bold-duotone";

// Вкладки заказа/просчёта/просмотра и фото — сегментный переключатель с иконками
defineProps<{ tabs: { name: string }[]; modelValue: string }>();
const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const icons: Record<string, Component> = {
  Заказчик: User,
  Умерший: Candle,
  Материалы: Layers,
  "Виды работ": Hammer,
  Услуги: Settings,
  Фото: Gallery,
  "Резные работы": Carving,
  "Художественые работы": Palette,
  "С установки": MapPoint,
  Макет: Mockup,
  "Предварительный макет": Preliminary,
};
</script>

<template>
  <Tabs :model-value="modelValue" @update:model-value="(v) => emit('update:modelValue', String(v))">
    <TabsList class="max-w-full justify-start overflow-x-auto">
      <TabsTrigger v-for="tab in tabs" :key="tab.name" :value="tab.name" class="flex-none px-2.5">
        <component :is="icons[tab.name]" v-if="icons[tab.name]" />{{ $td(tab.name) }}
      </TabsTrigger>
    </TabsList>
  </Tabs>
</template>
