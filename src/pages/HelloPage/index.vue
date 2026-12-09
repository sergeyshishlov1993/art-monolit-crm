<template>
  <div class="hello column items-center justify-center text-center q-gutter-y-md">
    <IconLogo class="hello__logo" />
    <h1 class="page-title">Добро пожаловать</h1>
    <p class="text-muted">
      Добро пожаловать в нашу систему! Начните работу, используя меню слева.
    </p>
  </div>
</template>

<script setup lang="ts">
import IconLogo from "@/assets/icons/IconLogo.vue";
</script>

<style lang="scss" scoped>
.hello {
  min-height: 60vh;
}
.hello__logo {
  width: 96px;
  height: 96px;
}
</style>
