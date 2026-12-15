<template>
  <div class="page">
    <div class="page-header">
      <Tabs v-model="tab" class="max-w-full">
        <TabsList class="h-10 max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="logins" class="px-3"><History />{{ $t("Входы") }}</TabsTrigger>
          <TabsTrigger value="bans" class="px-3"><Lock />{{ $t("Заблокированные") }}</TabsTrigger>
          <TabsTrigger value="stock" class="px-3"><Package />{{ $t("Склад") }}</TabsTrigger>
          <TabsTrigger value="errors" class="px-3"><TriangleAlert />{{ $t("Ошибки") }}</TabsTrigger>
        </TabsList>
      </Tabs>
      <Button v-if="tab === 'bans'" size="sm" @click="banIp = ''"><Lock />{{ $t("Заблокировать IP") }}</Button>
    </div>

    <section v-if="tab === 'logins'" class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-medium">{{ $t("Попытки входа") }}</h3>
        <Tabs v-model="days">
          <TabsList>
            <TabsTrigger v-for="p in periods" :key="p.value" :value="p.value" class="px-3">{{ p.label }}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <BarChart :labels="chart.labels" :values="chart.ok" :danger="{ values: chart.failed, names: [$t('Вход'), $t('Неверный пароль')] }" :format="String" />
    </section>

    <app-table v-if="tab === 'logins'" v-model:pagination="pagination" :rows="logins" :columns="loginColumns" :loading="loading">
      <template #body-cell-success="{ row }">
        <span :class="row.success ? 'text-emerald-600' : 'text-destructive'">{{ row.success ? $t("Вход") : $t("Неверный пароль") }}</span>
      </template>
      <template #body-cell-delete="{ row }">
        <IconButton v-if="row.ip && !bannedIps.has(row.ip)" :icon="Lock" :label="$t('Заблокировать IP')" danger @click="banIp = row.ip" />
      </template>
    </app-table>

    <app-table
      v-else-if="tab === 'bans'"
      v-model:pagination="pagination"
      :rows="bans"
      :columns="banColumns"
      row-key="ip"
      :loading="loading"
      :no-data-label="$t('Заблокированных IP нет')"
    >
      <template #body-cell-delete="{ row }">
        <IconButton
          :icon="Unlock"
          :label="$t('Разблокировать')"
          @click="confirmDelete($t('Разблокировать IP {0}?', [row.ip]), () => unban(row.ip), { title: $t('Разблокировка'), okLabel: $t('Разблокировать') })"
        />
      </template>
    </app-table>

    <app-table
      v-else-if="tab === 'stock'"
      v-model:pagination="pagination"
      :rows="stock"
      :columns="stockColumns"
      :loading="loading"
      :no-data-label="$t('Записей пока нет: журнал ведётся с этой версии CRM')"
    >
      <template #body-cell-change="{ value }">
        <span class="tabular-nums" :class="value > 0 ? 'text-emerald-600' : value < 0 && 'text-destructive'">{{ value > 0 ? "+" : "" }}{{ value }}</span>
      </template>
    </app-table>

    <app-table v-else v-model:pagination="pagination" :rows="errors" :columns="errorColumns" :loading="loading">
      <!-- стек — в подсказке по наведению -->
      <template #body-cell-message="{ row }"><span :title="row.stack">{{ row.message }}</span></template>
    </app-table>

    <BanIpDialog :ip="banIp" @close="banIp = null" @saved="loadBans" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from "vue";
import axios from "axios";
import { History, Lock, Package, TriangleAlert, Unlock } from "@/lib/icons";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BarChart from "@/components/Block/Charts/BarChart.vue";
import { Button } from "@/components/ui/button";
import BanIpDialog from "@/components/BanIpDialog.vue";
import IconButton from "@/components/base/IconButton.vue";
import { confirmDelete } from "@/services/confirm";
import { loginBuckets } from "@/utils/loginStats";
import type { LoginStat } from "@/utils/loginStats";
import { ApiUrl } from "@/services/api";
import { useOwner } from "@/stores/Owner";
import type { TableColumn } from "@/types/table";
import { dateLocale, tr, trData } from "@/i18n";

// Журналы владельца: входы (график и кто, когда, IP, гео), заблокированные IP, изменения остатков склада и ошибки сервера. Бэк отдаёт последние 500 записей.
const storeOwner = useOwner();
const tab = ref("logins");
const pagination = ref({ sortBy: "createdAt", descending: true, rowsPerPage: 20 });
const logins = ref<Record<string, unknown>[]>([]);
const errors = ref<Record<string, unknown>[]>([]);
const bans = ref<Record<string, unknown>[]>([]);
const stock = ref<Record<string, unknown>[]>([]);
const stats = ref<LoginStat[]>([]);
const loading = ref(true);

const periods = [
  { value: "1", label: tr("24 часа") },
  { value: "7", label: tr("7 дней") },
  { value: "30", label: tr("30 дней") },
];
const days = ref("7");
const chart = computed(() => loginBuckets(stats.value, Number(days.value)));

const banIp = ref<string | null>(null); // окно ручного бана
const bannedIps = computed(() => new Set(bans.value.map((b) => b.ip)));
const loadBans = () => axios.get(`${ApiUrl}/owner/ip-bans`).then((r) => (bans.value = r.data));
const unban = async (ip: string) => {
  await axios.delete(`${ApiUrl}/owner/ip-bans/${encodeURIComponent(ip)}`);
  bans.value = bans.value.filter((b) => b.ip !== ip);
};

const dateTime = (value: string) => new Date(value).toLocaleString(dateLocale);
const userName = (id: string | null) => storeOwner.rowsUser.find((u) => u.id === id)?.name ?? "—";

const loginColumns: TableColumn[] = [
  { name: "createdAt", label: tr("Когда"), field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "name", label: tr("Имя при входе"), field: "name", sortable: true, align: "left" },
  { name: "success", label: tr("Результат"), field: "success", sortable: true, align: "left" },
  { name: "ip", label: "IP", field: "ip", align: "left" },
  { name: "geo", label: tr("Гео"), field: "geo", sortable: true, align: "left" },
  { name: "userAgent", label: tr("Браузер"), field: "userAgent", align: "left", classes: "max-w-80 truncate" },
  { name: "delete", label: "", align: "right" },
];

const BAN_REASONS: Record<string, string> = { login: tr("Перебор паролей"), notFound: tr("Сканирование адресов"), manual: tr("Вручную") };
const banColumns: TableColumn[] = [
  { name: "createdAt", label: tr("Когда"), field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "ip", label: "IP", field: "ip", align: "left" },
  { name: "geo", label: tr("Гео"), field: "geo", sortable: true, align: "left" },
  { name: "kind", label: tr("Причина"), field: "kind", format: (v: string) => BAN_REASONS[v] ?? v, sortable: true, align: "left" },
  { name: "bannedUntil", label: tr("Заблокирован до"), field: "bannedUntil", format: (v: string) => (v.startsWith("9999") ? tr("Навсегда") : dateTime(v)), sortable: true, align: "left" },
  { name: "delete", label: "", align: "right" },
];

const stockColumns: TableColumn[] = [
  { name: "createdAt", label: tr("Когда"), field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "item", label: tr("Камень"), field: "item", sortable: true, align: "left" },
  { name: "before", label: tr("Было"), field: "before", align: "right" },
  { name: "after", label: tr("Стало"), field: "after", align: "right" },
  { name: "change", label: tr("Изменение"), field: (row) => Math.round((row.after - row.before) * 1000) / 1000, sortable: true, align: "right" },
  { name: "reason", label: tr("Почему"), field: "reason", format: trData, sortable: true, align: "left" },
  { name: "userId", label: tr("Кто"), field: "userId", format: userName, align: "left" },
];

const errorColumns: TableColumn[] = [
  { name: "createdAt", label: tr("Когда"), field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "userId", label: tr("Пользователь"), field: "userId", format: userName, align: "left" },
  { name: "request", label: tr("Запрос"), field: (row) => `${row.method} ${row.path}`, align: "left" },
  { name: "message", label: tr("Ошибка"), field: "message", format: trData, align: "left" },
];

onMounted(async () => {
  await Promise.all([
    axios.get(`${ApiUrl}/owner/login-logs`).then((r) => (logins.value = r.data)),
    axios.get(`${ApiUrl}/owner/login-stats`).then((r) => (stats.value = r.data)),
    loadBans(),
    axios.get(`${ApiUrl}/owner/stock-logs`).then((r) => (stock.value = r.data)),
    axios.get(`${ApiUrl}/owner/error-logs`).then((r) => (errors.value = r.data)),
    storeOwner.getAllUsers(),
  ]).finally(() => (loading.value = false));
});
</script>
