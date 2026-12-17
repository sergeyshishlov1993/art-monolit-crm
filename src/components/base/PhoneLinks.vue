<script setup lang="ts">
import { computed } from "vue";
import { Phone } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { contactLinks } from "@/utils/phone";

// Кнопки связи с клиентом: позвонить или написать в мессенджер по его номеру.
const props = defineProps<{ phone?: string | null }>();
const links = computed(() => contactLinks(props.phone));
const messengers = ["Telegram", "Viber", "WhatsApp"] as const;
</script>

<template>
  <div v-if="links" class="flex flex-wrap gap-1.5">
    <Button variant="outline" size="sm" class="px-2" as="a" :href="links.call" :aria-label="$t('Позвонить')" :title="$t('Позвонить')"><Phone /></Button>
    <Button v-for="name in messengers" :key="name" variant="outline" size="sm" class="px-2 text-xs" as="a" :href="links[name]" target="_blank" rel="noopener">{{ name }}</Button>
  </div>
</template>
