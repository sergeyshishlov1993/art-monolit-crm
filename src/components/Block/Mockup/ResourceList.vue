<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useLocalStorage } from "@vueuse/core";
import { toast } from "vue-sonner";
import { Gallery, Loader2, Trash2 } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import IconButton from "@/components/base/IconButton.vue";
import PickTile from "@/components/Block/Mockup/PickTile.vue";
import { addResource, deleteResource, fetchResources, uploadDraftPhoto } from "@/services/mockupDrafts";
import type { MockupResource, ResourceKind } from "@/services/mockupDrafts";
import { confirmDelete } from "@/services/confirm";
import { loadImage } from "@/utils/mockup";
import { tr } from "@/i18n";

// Картинки, загруженные в CRM, общие для всех: ресурсы (part — стекло, плиты) или свои памятники (monument).
// Один загруженный файл сразу выбирается. disabled — загружать можно, выбирать пока нельзя.
const props = defineProps<{ kind: ResourceKind; disabled?: boolean; activeId?: string; loadingId?: string | null }>();
// removed — картинку удалили из общего списка.
const emit = defineEmits<{ pick: [resource: MockupResource]; removed: [id: string] }>();
const fileInput = ref<HTMLInputElement>();
defineExpose({ openFile: () => fileInput.value?.click() });

const RECENT = 4;
const list = ref<MockupResource[]>([]);
const loading = ref(true);
const failed = ref(false);
const uploading = ref(false);
const search = ref("");
const recentIds = useLocalStorage<string[]>(`mockupRecent:${props.kind}`, []); // недавние — свои в каждом браузере
const recent = computed(() => recentIds.value.flatMap((id) => list.value.find((r) => r.id === id) ?? []));
const found = computed(() => list.value.filter((r) => r.name.toLowerCase().includes(search.value.trim().toLowerCase())));
// Искать или повторять в «Недавних» незачем, когда список и так короткий
const groups = computed(() => [
  ...(recent.value.length && !search.value.trim() && list.value.length > RECENT ? [{ title: tr("Недавние"), items: recent.value }] : []),
  { title: tr("Все загруженные"), items: found.value },
]);

async function load() {
  loading.value = true;
  failed.value = false;
  try {
    list.value = await fetchResources(props.kind);
  } catch (error) {
    console.error("Ошибка загрузки списка картинок:", error);
    failed.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(load);

function pick(r: MockupResource) {
  recentIds.value = [r.id, ...recentIds.value.filter((id) => id !== r.id)].slice(0, RECENT);
  emit("pick", r);
}

async function upload(file: File) {
  const local = URL.createObjectURL(file);
  try {
    await loadImage(local); // битый файл в общий список не пускаем
    const { key } = await uploadDraftPhoto(file, undefined, "resources");
    const added = await addResource({ kind: props.kind, fileKey: key, name: file.name.replace(/\.[^.]+$/, "") || file.name });
    list.value.unshift(added);
    return added;
  } catch (error) {
    console.error("Ошибка загрузки картинки:", error);
    toast.error(tr("Не удалось загрузить «{0}»", [file.name]));
  } finally {
    URL.revokeObjectURL(local);
  }
}
async function onFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = "";
  uploading.value = true;
  let last: MockupResource | undefined;
  for (const file of files) last = await upload(file);
  uploading.value = false;
  if (files.length === 1 && last && !props.disabled) pick(last);
}

const remove = (r: MockupResource) =>
  confirmDelete(props.activeId === r.id
    ? tr("Удалить «{0}»? Из списка картинка пропадёт у всех и уберётся отсюда, в готовых макетах останется.", [r.name])
    : tr("Удалить «{0}»? Из списка картинка пропадёт у всех, в готовых макетах останется.", [r.name]), async () => {
    try {
      await deleteResource(r.id);
      list.value = list.value.filter((x) => x.id !== r.id);
      emit("removed", r.id);
    } catch (error) {
      console.error("Ошибка удаления картинки:", error);
      toast.error(tr("Не удалось удалить «{0}»", [r.name]));
    }
  });
</script>

<template>
  <div class="flex flex-col gap-3">
    <label
      class="bg-muted/40 focus-within:ring-ring/50 flex flex-col items-center gap-2 rounded-xl p-4 text-center text-sm focus-within:ring-3"
      :class="uploading ? 'opacity-50' : 'hover:bg-muted cursor-pointer'"
    >
      <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" multiple class="sr-only" :disabled="uploading" @change="onFiles" />
      <Loader2 v-if="uploading" class="text-muted-foreground size-8" /><Gallery v-else class="text-muted-foreground size-8" />
      {{ uploading ? $t("Загрузка") : kind === "part" ? $t("Загрузить ресурс") : $t("Загрузить памятник") }}
    </label>

    <p v-if="loading" class="text-muted-foreground flex items-center gap-2 text-xs"><Loader2 class="size-4 shrink-0" />{{ $t("Загрузка") }}</p>
    <div v-else-if="failed" class="text-muted-foreground text-xs" role="alert">
      {{ $t("Не удалось загрузить список.") }}
      <button type="button" class="text-foreground underline" @click="load">{{ $t("Повторить") }}</button>
    </div>
    <p v-else-if="!list.length" class="text-muted-foreground text-xs">{{ $t("Пока ничего не загружено.") }}</p>
    <template v-else>
      <Input v-model="search" type="search" :placeholder="$t('Поиск по названию')" :aria-label="$t('Поиск по названию')" />
      <section v-for="g in groups" :key="g.title" class="flex flex-col gap-1.5">
        <h3 class="text-muted-foreground text-xs">{{ g.title }}</h3>
        <div class="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
          <div v-for="r in g.items" :key="r.id" class="relative grid">
            <PickTile :name="r.name" :image-url="r.url" :active="activeId === r.id" :loading="loadingId === r.id" :disabled="disabled || !!loadingId" @click="pick(r)" />
            <IconButton v-if="r.mine" :icon="Trash2" :label="$t('Удалить «{0}»', [r.name])" danger class="bg-background/80 absolute top-2 right-2" @click="remove(r)" />
          </div>
        </div>
        <p v-if="!g.items.length" class="text-muted-foreground text-xs">{{ $t("Ничего не найдено") }}</p>
      </section>
    </template>
  </div>
</template>
