<script setup lang="ts">
import { Check } from "@/lib/icons";
import { Button } from "@/components/ui/button";

// «Сохранить» в строке таблицы: заметная, пока в строке есть несохранённые изменения. Клик — на саму кнопку.
defineProps<{ changed?: boolean }>();
</script>

<template>
  <Button size="sm" :variant="changed ? 'default' : 'outline'" :disabled="!changed"><Check />Сохранить</Button>
</template>
