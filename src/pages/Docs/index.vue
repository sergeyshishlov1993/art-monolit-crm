<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import SearchInput from "@/components/base/SearchInput.vue";
import { Book, Code } from "@/lib/icons";
import { usePermissionStore } from "@/stores/PermissionStore";
import { fetchApiDocs } from "@/services/docs";
import type { ApiAccess, ApiDocs } from "@/services/docs";
import { USER_DOCS, visibleDocs } from "./userDocs";

// Документация: сотрудник видит разделы по своим правам, владелец — всё. Вкладка API — право docs_dev или владелец.
const permissionStore = usePermissionStore();
const tabs = computed(() => [
  { name: "users", label: "Сотрудникам", icon: Book },
  ...(permissionStore.hasPermission("docs_dev") ? [{ name: "dev", label: "Разработчику", icon: Code }] : []),
]);
const tab = ref("users");
const search = ref("");
const q = computed(() => (search.value ?? "").trim().toLowerCase());
const hit = (...parts: (string | undefined)[]) => !q.value || parts.some((p) => p?.toLowerCase().includes(q.value));

const userSections = computed(() => visibleDocs(USER_DOCS, permissionStore.hasPermission, permissionStore.isOwner, search.value ?? ""));

const api = ref<ApiDocs | null>(null);
watch(tab, async (name) => {
  if (name === "dev" && !api.value) api.value = await fetchApiDocs().catch(() => null); // ошибку показывает общий перехватчик
});

const label = (key: string) => api.value?.permissions.find((p) => p.key === key)?.label ?? key;
const accessText = (access: ApiAccess) =>
  access === "public" ? "Без входа" : access === "auth" ? "Любой вошедший" : access === "owner" ? "Только владелец" : access.map(label).join(" или ");
const METHOD_VARIANT = { GET: "secondary", POST: "default", PUT: "default", DELETE: "destructive" } as const;

const schema = computed(() => (api.value?.schema ?? []).filter((s) => hit(s.title, ...s.text)));
const permissions = computed(() => (api.value?.permissions ?? []).filter((p) => hit(p.key, p.label, p.gives)));
// Методы по группам в порядке документации
const groups = computed(() => {
  const map = new Map<string, ApiDocs["endpoints"]>();
  for (const e of api.value?.endpoints ?? []) {
    if (!hit(e.group, e.method, e.path, e.about, e.params, e.query, e.body, e.returns, accessText(e.access))) continue;
    map.set(e.group, [...(map.get(e.group) ?? []), e]);
  }
  return [...map];
});
</script>

<template>
  <div class="page">
    <div class="page-header">
      <Tabs v-model="tab">
        <TabsList class="h-10 max-w-full justify-start overflow-x-auto">
          <TabsTrigger v-for="t in tabs" :key="t.name" :value="t.name" class="px-3"><component :is="t.icon" />{{ t.label }}</TabsTrigger>
        </TabsList>
      </Tabs>
      <SearchInput v-model="search" placeholder="Поиск по документации" />
    </div>

    <div v-if="tab === 'users'" class="grid gap-4 xl:grid-cols-2">
      <section v-for="s in userSections" :key="s.title" class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
        <h3 class="font-medium">{{ s.title }}</h3>
        <ul class="text-muted-foreground flex list-disc flex-col gap-1.5 pl-5 text-sm">
          <li v-for="item in s.items" :key="item">{{ item }}</li>
        </ul>
      </section>
      <p v-if="!userSections.length" class="text-muted-foreground text-sm">Ничего не найдено</p>
    </div>

    <div v-else class="flex flex-col gap-4">
      <p v-if="!api" class="text-muted-foreground text-sm">Загружаем…</p>
      <template v-else>
        <div v-if="schema.length || permissions.length" class="grid gap-4 xl:grid-cols-2">
          <section v-for="s in schema" :key="s.title" class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
            <h3 class="font-medium">{{ s.title }}</h3>
            <p v-for="line in s.text" :key="line" class="text-muted-foreground text-sm">{{ line }}</p>
          </section>
          <section v-if="permissions.length" class="bg-card flex flex-col gap-3 rounded-2xl border p-4 xl:col-span-2">
            <h3 class="font-medium">Ключи прав</h3>
            <div v-for="p in permissions" :key="p.key" class="grid gap-1 border-t pt-2 text-sm first-of-type:border-t-0 sm:grid-cols-[180px_200px_1fr]">
              <code class="font-mono text-xs">{{ p.key }}</code>
              <span>{{ p.label }}</span>
              <span class="text-muted-foreground">{{ p.gives }}</span>
            </div>
          </section>
        </div>

        <section v-for="[group, endpoints] in groups" :key="group" class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
          <h3 class="font-medium">{{ group }}</h3>
          <div v-for="e in endpoints" :key="e.method + e.path" class="flex flex-col gap-1.5 border-t pt-3 text-sm first-of-type:border-t-0 first-of-type:pt-0">
            <div class="flex flex-wrap items-center gap-2">
              <Badge :variant="METHOD_VARIANT[e.method as keyof typeof METHOD_VARIANT]" class="font-mono">{{ e.method }}</Badge>
              <code class="font-mono text-[13px] break-all">{{ e.path }}</code>
              <Badge variant="outline">{{ accessText(e.access) }}</Badge>
            </div>
            <p>{{ e.about }}</p>
            <dl class="text-muted-foreground grid gap-x-3 gap-y-1 sm:grid-cols-[110px_1fr]">
              <template v-for="[name, value] in [['Параметры', e.params], ['Query', e.query], ['Тело', e.body], ['Ответ', e.returns]]" :key="name">
                <template v-if="value">
                  <dt class="text-foreground/80">{{ name }}</dt>
                  <dd class="font-mono text-xs leading-5 break-words">{{ value }}</dd>
                </template>
              </template>
            </dl>
          </div>
        </section>
        <p v-if="!groups.length && !schema.length && !permissions.length" class="text-muted-foreground text-sm">Ничего не найдено</p>
      </template>
    </div>
  </div>
</template>
