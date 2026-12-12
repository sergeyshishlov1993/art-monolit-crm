<template>
  <div class="page">
    <div class="page-header">
      <Tabs v-model="tab">
        <TabsList class="h-10">
          <TabsTrigger value="logins" class="px-3"><History />Входы</TabsTrigger>
          <TabsTrigger value="errors" class="px-3"><TriangleAlert />Ошибки</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>

    <app-table v-if="tab === 'logins'" v-model:pagination="pagination" :rows="logins" :columns="loginColumns" :loading="loading">
      <template #body-cell-success="{ row }">
        <span :class="row.success ? 'text-emerald-600' : 'text-destructive'">{{ row.success ? "Вход" : "Неверный пароль" }}</span>
      </template>
    </app-table>

    <app-table v-else v-model:pagination="pagination" :rows="errors" :columns="errorColumns" :loading="loading">
      <!-- стек — в подсказке по наведению -->
      <template #body-cell-message="{ row }"><span :title="row.stack">{{ row.message }}</span></template>
    </app-table>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import axios from "axios";
import { History, TriangleAlert } from "@/lib/icons";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiUrl } from "@/services/api";
import { useOwner } from "@/stores/Owner";
import type { TableColumn } from "@/types/table";

// Журналы владельца: входы (кто, когда, IP, гео) и ошибки сервера. Бэк отдаёт последние 500 записей.
const storeOwner = useOwner();
const tab = ref("logins");
const pagination = ref({ sortBy: "createdAt", descending: true, rowsPerPage: 20 });
const logins = ref<Record<string, unknown>[]>([]);
const errors = ref<Record<string, unknown>[]>([]);
const loading = ref(true);

const dateTime = (value: string) => new Date(value).toLocaleString("ru-RU");
const userName = (id: string | null) => storeOwner.rowsUser.find((u) => u.id === id)?.name ?? "—";

const loginColumns: TableColumn[] = [
  { name: "createdAt", label: "Когда", field: "createdAt", format: dateTime, sortable: true, align: "left" },
  { name: "name", label: "Имя при входе", field: "name", sortable: true, align: "left" },
  { name: "success", label: "Результат", field: "success", sortable: true, align: "left" },
  { name: "ip", label: "IP", field: "ip", align: "left" },
  { name: "geo", label: "Гео", field: "geo", sortable: true, align: "left" },
  { name: "userAgent", label: "Браузер", field: "userAgent", align: "left", classes: "max-w-80 truncate" },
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
    axios.get(`${ApiUrl}/owner/error-logs`).then((r) => (errors.value = r.data)),
    storeOwner.getAllUsers(),
  ]).finally(() => (loading.value = false));
});
</script>
