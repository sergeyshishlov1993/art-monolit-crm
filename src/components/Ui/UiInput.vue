<script setup>
const props = defineProps({
  type: String,
  placeholder: String,
  value: String,
});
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
