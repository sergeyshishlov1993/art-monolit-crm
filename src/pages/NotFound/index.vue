<script setup lang="ts">
import { Button } from "@/components/ui/button";
</script>

<template>
  <div class="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
    <h2 class="text-2xl font-bold tracking-tight">{{ $t("Страница не найдена") }}</h2>
    <p class="text-muted-foreground max-w-md">{{ $t("Проверьте адрес или вернитесь на главную.") }}</p>
    <Button as-child><router-link to="/">{{ $t("На главную") }}</router-link></Button>
  </div>
</template>
