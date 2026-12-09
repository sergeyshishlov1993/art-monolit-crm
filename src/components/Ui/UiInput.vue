<script setup lang="ts">
const props = defineProps<{
  type?: string;
  placeholder?: string;
  value?: string;
}>();
</script>

<template>
  <input
    :type="props.type"
    :placeholder="props.placeholder"
    :value="props.value"
  />
</template>

<style lang="scss" scoped>
input {
  background: transparent;
  color: inherit;
  font: inherit;
}
</style>
