<template>
  <div class="page">
    <div class="page-header">
      <Tabs v-model="tab" class="max-w-full">
        <TabsList class="h-10 max-w-full justify-start overflow-x-auto">
          <TabsTrigger value="logins" class="px-3"><History />Входы</TabsTrigger>
          <TabsTrigger value="bans" class="px-3"><Lock />Заблокированные</TabsTrigger>
          <TabsTrigger value="stock" class="px-3"><Package />Склад</TabsTrigger>
          <TabsTrigger value="errors" class="px-3"><TriangleAlert />Ошибки</TabsTrigger>
        </TabsList>
      </Tabs>
      <Button v-if="tab === 'bans'" size="sm" @click="banIp = ''"><Lock />Заблокировать IP</Button>
    </div>

    <section v-if="tab === 'logins'" class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-medium">Попытки входа</h3>
        <Tabs v-model="days">
          <TabsList>
            <TabsTrigger v-for="p in periods" :key="p.value" :value="p.value" class="px-3">{{ p.label }}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <BarChart :labels="chart.labels" :values="chart.ok" :danger="{ values: chart.failed, names: ['Вход', 'Неверный пароль'] }" :format="String" />
    </section>

    <app-table v-if="tab === 'logins'" v-model:pagination="pagination" :rows="logins" :columns="loginColumns" :loading="loading">
      <template #body-cell-success="{ row }">
        <span :class="row.success ? 'text-emerald-600' : 'text-destructive'">{{ row.success ? "Вход" : "Неверный пароль" }}</span>
      </template>
      <template #body-cell-delete="{ row }">
        <IconButton v-if="row.ip && !bannedIps.has(row.ip)" :icon="Lock" label="Заблокировать IP" danger @click="banIp = row.ip" />
      </template>
    </app-table>

    <app-table
      v-else-if="tab === 'bans'"
      v-model:pagination="pagination"
      :rows="bans"
      :columns="banColumns"
      row-key="ip"
      :loading="loading"
      no-data-label="Заблокированных IP нет"
    >
      <template #body-cell-delete="{ row }">
        <IconButton
          :icon="Unlock"
          label="Разблокировать"
          @click="confirmDelete(`Разблокировать IP ${row.ip}?`, () => unban(row.ip), { title: 'Разблокировка', okLabel: 'Разблокировать' })"
        />
      </template>
    </app-table>

    <app-table
      v-else-if="tab === 'stock'"
      v-model:pagination="pagination"
      :rows="stock"
      :columns="stockColumns"
      :loading="loading"
      no-data-label="Записей пока нет: журнал ведётся с этой версии CRM"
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
  { value: "1", label: "24 часа" },
  { value: "7", label: "7 дней" },
  { value: "30", label: "30 дней" },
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

const dateTime = (value: string) => new Date(value).toLocaleString("ru-RU");
const userName = (id: string | null) => storeOwner.rowsUser.find((u) => u.id === id)?.name ?? "—";

const loginColumns: TableColumn[] = [
  { name: "createdAt", label: "Когда", field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "name", label: "Имя при входе", field: "name", sortable: true, align: "left" },
  { name: "success", label: "Результат", field: "success", sortable: true, align: "left" },
  { name: "ip", label: "IP", field: "ip", align: "left" },
  { name: "geo", label: "Гео", field: "geo", sortable: true, align: "left" },
  { name: "userAgent", label: "Браузер", field: "userAgent", align: "left", classes: "max-w-80 truncate" },
  { name: "delete", label: "", align: "right" },
];

const BAN_REASONS: Record<string, string> = { login: "Перебор паролей", notFound: "Сканирование адресов", manual: "Вручную" };
const banColumns: TableColumn[] = [
  { name: "createdAt", label: "Когда", field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "ip", label: "IP", field: "ip", align: "left" },
  { name: "geo", label: "Гео", field: "geo", sortable: true, align: "left" },
  { name: "kind", label: "Причина", field: "kind", format: (v: string) => BAN_REASONS[v] ?? v, sortable: true, align: "left" },
  { name: "bannedUntil", label: "Заблокирован до", field: "bannedUntil", format: (v: string) => (v.startsWith("9999") ? "Навсегда" : dateTime(v)), sortable: true, align: "left" },
  { name: "delete", label: "", align: "right" },
];

const stockColumns: TableColumn[] = [
  { name: "createdAt", label: "Когда", field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "item", label: "Камень", field: "item", sortable: true, align: "left" },
  { name: "before", label: "Было", field: "before", align: "right" },
  { name: "after", label: "Стало", field: "after", align: "right" },
  { name: "change", label: "Изменение", field: (row) => Math.round((row.after - row.before) * 1000) / 1000, sortable: true, align: "right" },
  { name: "reason", label: "Почему", field: "reason", sortable: true, align: "left" },
  { name: "userId", label: "Кто", field: "userId", format: userName, align: "left" },
];

const errorColumns: TableColumn[] = [
  { name: "createdAt", label: "Когда", field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "userId", label: "Пользователь", field: "userId", format: userName, align: "left" },
  { name: "request", label: "Запрос", field: (row) => `${row.method} ${row.path}`, align: "left" },
  { name: "message", label: "Ошибка", field: "message", align: "left" },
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
