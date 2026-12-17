<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useWindowScroll } from "@vueuse/core";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import NothingFound from "@/components/base/NothingFound.vue";
import SearchInput from "@/components/base/SearchInput.vue";
import { ArrowUp, Book, Check, Code } from "@/lib/icons";
import { usePermissionStore } from "@/stores/PermissionStore";
import { fetchApiDocs } from "@/services/docs";
import type { ApiAccess, ApiDocs } from "@/services/docs";
import { MATRIX_COLUMNS, MATRIX_ROWS, USER_DOCS, visibleDocs } from "./userDocs";
import { tr } from "@/i18n";

// Документация: оглавление слева, текст статьёй справа. Сотрудник видит разделы по своим правам, владелец — всё.
// Вкладка API — право docs_dev или владелец.
const permissionStore = usePermissionStore();
const tabs = computed(() => [
  { name: "users", label: tr("Сотрудникам"), icon: Book },
  ...(permissionStore.hasPermission("docs_dev") ? [{ name: "dev", label: tr("Разработчику"), icon: Code }] : []),
]);
const tab = ref("users");
const search = ref("");
const q = computed(() => (search.value ?? "").trim().toLowerCase());
const hit = (...parts: (string | undefined)[]) => !q.value || parts.some((p) => p?.toLowerCase().includes(q.value));

// Сотрудникам
const MATRIX_TITLE = tr("Кто что может");
const matrixRows = computed(() => (hit(MATRIX_TITLE) ? MATRIX_ROWS : MATRIX_ROWS.filter((r) => hit(r.action, r.note))));
// Свои столбцы подсвечиваем сотруднику; у владельца — только «Владелец».
const mine = (key: string) => !permissionStore.isOwner && permissionStore.permissions.includes(key);
const userSections = computed(() => visibleDocs(USER_DOCS, permissionStore.hasPermission, permissionStore.isOwner, search.value ?? ""));

// Разработчику
const api = ref<ApiDocs | null>(null);
watch(tab, async (name) => {
  if (name === "dev" && !api.value) api.value = await fetchApiDocs().catch(() => null); // ошибку показывает общий перехватчик
});
const label = (key: string) => api.value?.permissions.find((p) => p.key === key)?.label ?? key;
const accessText = (access: ApiAccess) =>
  access === "public" ? tr("Без входа") : access === "auth" ? tr("Любой вошедший") : access === "owner" ? tr("Только владелец") : access.map(label).join(tr(" или "));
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

const toc = computed(() =>
  tab.value === "users"
    ? [...(matrixRows.value.length ? [{ id: "matrix", title: MATRIX_TITLE }] : []), ...userSections.value.map((s, i) => ({ id: `u${i}`, title: s.title }))]
    : [
        ...schema.value.map((s, i) => ({ id: `s${i}`, title: s.title })),
        ...(permissions.value.length ? [{ id: "perm", title: tr("Ключи прав") }] : []),
        ...groups.value.map(([g], i) => ({ id: `g${i}`, title: g })),
      ],
);
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

// Где читаем: текущий раздел — последний, чей заголовок ушёл под верх экрана; внизу страницы — последний.
// В оглавлении пройденные разделы яркие, текущий выделен, впереди — бледные.
const { y } = useWindowScroll();
const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
const active = ref(0);
watch(
  [y, toc],
  () => {
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    const passed = toc.value.filter((t) => (document.getElementById(t.id)?.getBoundingClientRect().top ?? Infinity) <= 120).length;
    active.value = atBottom ? toc.value.length - 1 : Math.max(0, passed - 1);
  },
  { flush: "post", immediate: true },
);
const tocClass = (i: number) =>
  i === active.value
    ? "bg-secondary text-foreground font-medium before:bg-primary before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full"
    : i < active.value
      ? "text-foreground/90"
      : "text-muted-foreground";

const sectionClass = "scroll-mt-6 border-t pt-8 mt-8 first:mt-0 first:border-t-0 first:pt-0";
// Заголовок раздела: крупно, с цветной полосой слева.
const headingClass = "border-primary border-l-4 pl-3 text-2xl leading-8 font-semibold";
const textClass = "text-foreground/90 max-w-3xl text-[15px] leading-7 sm:text-base";
</script>

<template>
  <div class="page">
    <div class="page-header">
      <Tabs v-model="tab">
        <TabsList class="h-10 max-w-full justify-start overflow-x-auto">
          <TabsTrigger v-for="t in tabs" :key="t.name" :value="t.name" class="px-3"><component :is="t.icon" />{{ t.label }}</TabsTrigger>
        </TabsList>
      </Tabs>
      <SearchInput v-model="search" :placeholder="$t('Поиск по документации')" />
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
      <nav :aria-label="$t('Оглавление')" class="flex gap-1 overflow-x-auto lg:sticky lg:top-6 lg:flex-col lg:self-start">
        <button
          v-for="(item, i) in toc"
          :key="item.id"
          type="button"
          class="hover:bg-secondary hover:text-foreground relative shrink-0 rounded-lg px-3 py-2 text-left text-[15px] transition-colors"
          :class="tocClass(i)"
          :aria-current="i === active ? 'location' : undefined"
          @click="scrollTo(item.id)"
        >
          {{ item.title }}
        </button>
      </nav>

      <article class="bg-card min-w-0 rounded-2xl border p-5 sm:p-8">
        <template v-if="tab === 'users'">
          <section v-if="matrixRows.length" id="matrix" :class="sectionClass">
            <h2 :class="[headingClass, 'mb-3']">{{ MATRIX_TITLE }}</h2>
            <p :class="[textClass, 'mb-4']">
              {{ $t("Роль — набор прав, её собирает владелец. Столбцы — права, строки — что они открывают.") }}
              {{ permissionStore.isOwner ? $t("Владелец может всё.") : $t("Ваши права подсвечены.") }}
            </p>
            <div class="overflow-x-auto rounded-xl border">
              <table class="w-full min-w-[990px] text-[15px] sm:min-w-[1100px]">
                <thead>
                  <tr class="bg-secondary/60">
                    <th class="bg-card sticky left-0 z-10 w-[150px] px-3 py-3 text-left font-medium sm:w-[280px]">{{ $t("Что можно") }}</th>
                    <th
                      v-for="c in MATRIX_COLUMNS"
                      :key="c.key"
                      class="w-[84px] px-2 py-3 text-center text-[length:var(--text-13)] leading-4 font-medium"
                      :class="mine(c.key) && 'bg-primary/15'"
                    >
                      {{ c.label }}
                    </th>
                    <th class="w-[84px] px-2 py-3 text-center text-[length:var(--text-13)] font-medium" :class="permissionStore.isOwner && 'bg-primary/15'">{{ $t("Владелец") }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in matrixRows" :key="r.action" class="border-t">
                    <td class="bg-card sticky left-0 z-10 px-3 py-3 text-sm sm:text-[15px]">
                      {{ r.action }}
                      <span v-if="r.note" class="text-muted-foreground block text-sm">{{ r.note }}</span>
                    </td>
                    <td v-for="c in MATRIX_COLUMNS" :key="c.key" class="px-2 py-3 text-center" :class="mine(c.key) && 'bg-primary/10'">
                      <Check v-if="r.keys.includes(c.key)" class="text-primary inline size-5" :aria-label="$t('да')" />
                      <span v-else class="text-muted-foreground/50">—</span>
                    </td>
                    <td class="px-2 py-3 text-center" :class="permissionStore.isOwner && 'bg-primary/10'">
                      <Check class="text-primary inline size-5" :aria-label="$t('да')" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-for="(s, i) in userSections" :id="`u${i}`" :key="s.title" :class="sectionClass">
            <h2 :class="[headingClass, 'mb-5']">{{ s.title }}</h2>
            <ul :class="[textClass, 'flex list-disc flex-col gap-2 pl-5']">
              <li v-for="item in s.items" :key="item">{{ item }}</li>
            </ul>
          </section>
        </template>

        <template v-else>
          <p v-if="!api" class="text-muted-foreground">{{ $t("Загружаем…") }}</p>
          <template v-else>
            <section v-for="(s, i) in schema" :id="`s${i}`" :key="s.title" :class="sectionClass">
              <h2 :class="[headingClass, 'mb-5']">{{ s.title }}</h2>
              <p v-for="line in s.text" :key="line" :class="[textClass, 'mb-3 last:mb-0']">{{ line }}</p>
            </section>

            <section v-if="permissions.length" id="perm" :class="sectionClass">
              <h2 :class="[headingClass, 'mb-5']">{{ $t("Ключи прав") }}</h2>
              <div class="overflow-x-auto rounded-xl border">
                <table class="w-full min-w-[640px] text-[15px]">
                  <thead>
                    <tr class="bg-secondary/60 text-left">
                      <th class="px-3 py-3 font-medium">{{ $t("Ключ") }}</th>
                      <th class="px-3 py-3 font-medium">{{ $t("В CRM") }}</th>
                      <th class="px-3 py-3 font-medium">{{ $t("Что даёт") }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="p in permissions" :key="p.key" class="border-t align-top">
                      <td class="px-3 py-3 font-mono text-sm">{{ p.key }}</td>
                      <td class="px-3 py-3">{{ p.label }}</td>
                      <td class="text-foreground/80 px-3 py-3">{{ p.gives }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section v-for="([group, endpoints], i) in groups" :id="`g${i}`" :key="group" :class="sectionClass">
              <h2 :class="[headingClass, 'mb-3']">{{ group }}</h2>
              <div v-for="e in endpoints" :key="e.method + e.path" class="bg-secondary/60 mb-3 flex flex-col gap-2 rounded-xl border p-4 last:mb-0">
                <div class="flex flex-wrap items-center gap-2">
                  <Badge :variant="METHOD_VARIANT[e.method as keyof typeof METHOD_VARIANT]" class="font-mono text-[length:var(--text-13)]">{{ e.method }}</Badge>
                  <code class="font-mono text-[15px] font-medium break-all">{{ e.path }}</code>
                  <Badge variant="outline" class="text-[length:var(--text-13)]">{{ accessText(e.access) }}</Badge>
                </div>
                <p :class="textClass">{{ e.about }}</p>
                <dl class="grid grid-cols-1 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[100px_1fr]">
                  <template v-for="[name, value] in [['Параметры', e.params], ['Query', e.query], ['Тело', e.body], ['Ответ', e.returns]]" :key="name">
                    <template v-if="value">
                      <dt class="text-muted-foreground">{{ $td(name) }}</dt>
                      <dd class="font-mono text-[length:var(--text-13)] leading-6 break-words">{{ value }}</dd>
                    </template>
                  </template>
                </dl>
              </div>
            </section>
          </template>
        </template>

        <NothingFound v-if="!toc.length && (tab === 'users' || api)" @reset="search = ''" />
      </article>
    </div>

    <!-- В body: у main есть backdrop-filter, внутри него fixed крепится к main, а не к экрану. -->
    <Teleport to="body">
      <Button
        v-if="y > 400"
        size="icon-lg"
        class="fixed right-6 bottom-6 z-40 rounded-full shadow-lg"
        :aria-label="$t('Наверх')"
        @click="toTop"
      >
        <ArrowUp />
      </Button>
    </Teleport>
  </div>
</template>
