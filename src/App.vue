<script setup lang="ts">
import { Toaster } from "@/components/ui/sonner";
import { isDark } from "@/services/theme";
</script>

<template>
  <router-view />
  <Toaster position="top-right" rich-colors close-button :theme="isDark ? 'dark' : 'light'" />
</template>
