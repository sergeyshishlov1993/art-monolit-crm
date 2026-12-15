<template>
  <div class="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
    <span class="grid size-24 place-items-center rounded-3xl bg-black ring-1 ring-white/10">
      <IconLogo class="size-16" />
    </span>
    <h2 class="text-3xl font-bold tracking-tight">{{ $t("Добро пожаловать") }}</h2>
    <p class="text-muted-foreground max-w-md">{{ $t("Добро пожаловать в нашу систему! Начните работу, используя меню слева.") }}</p>
  </div>
</template>

<script setup lang="ts">
import IconLogo from "@/assets/icons/IconLogo.vue";
</script>
