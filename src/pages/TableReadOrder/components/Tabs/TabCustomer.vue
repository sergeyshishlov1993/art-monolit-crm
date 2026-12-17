<template>
  <div>
    <app-table :rows="data" :columns="columns" row-key="id" hide-bottom :pagination="{ rowsPerPage: 0 }">
      <template #body="{ row, cols }">
        <TableRow>
          <TableCell v-for="col in cols" :key="col.name" :class="col.classes">
            <IconButton
              v-if="col.name === 'expand'"
              :icon="expanded.has(row.id) ? ChevronUp : ChevronDown"
              :label="expanded.has(row.id) ? $t('Свернуть') : $t('Подробнее')"
              @click.stop="toggle(row.id)"
            />
            <template v-else>{{ row[col.field as string] }}</template>
          </TableCell>
        </TableRow>

        <TableRow v-show="expanded.has(row.id)" class="hover:bg-transparent">
          <TableCell :colspan="cols.length" class="whitespace-normal">
            <div class="text-muted-foreground grid gap-1 px-3 py-2">
              <p><strong class="text-foreground">{{ $t("Детали заказа") }}</strong></p>
              <p>{{ $t("Имя:") }} {{ row.firstName }} {{ row.secondName }}</p>
              <p>{{ $t("Телефон:") }} {{ row.phone }}</p>
              <p>{{ $t("Адрес:") }} {{ row.address }}</p>
              <p v-if="row.burial">{{ $t("Место захоронения") }}: {{ row.burial }}</p>
              <p>{{ $t("Комментарий:") }} {{ row.comment }}</p>
              <p>{{ $t("Дата создания:") }} {{ row.createdAt }}</p>
            </div>
          </TableCell>
        </TableRow>
      </template>
    </app-table>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from "vue";
import { ChevronDown, ChevronUp } from "@/lib/icons";
import { TableCell, TableRow } from "@/components/ui/table";
import IconButton from "@/components/base/IconButton.vue";
import type { TableColumn } from "@/types/table";
import type { ReadOrderCustomer } from "../../composables/useOrderData";
import { dateLocale, tr } from "@/i18n";

// rows не обязательный, как и раньше; useOrderTabs передаёт его всегда
const props = defineProps<{
  rows?: ReadOrderCustomer;
}>();

// Раскрытые строки (детали под строкой)
const expanded = ref(new Set<unknown>());
const toggle = (id: unknown) => {
  if (!expanded.value.delete(id)) expanded.value.add(id);
};

const columns = ref<TableColumn[]>([
  { name: "expand", label: "", classes: "w-12" },
  { name: "firstName", align: "left", label: tr("Имя"), field: "firstName" },
  { name: "secondName", align: "left", label: tr("Фамилия"), field: "secondName" },
  { name: "phone", align: "left", label: tr("Телефон"), field: "phone" },
  { name: "address", align: "left", label: tr("Адрес"), field: "address" },
  { name: "comment", align: "left", label: tr("Комментарий"), field: "comment", classes: "max-w-[150px] truncate" },
  { name: "createdAt", align: "left", label: tr("Дата создания"), field: "createdAt" },
]);

const data = computed(() => {
  return [
    {
      id: props.rows!.id,
      firstName: props.rows!.firstName,
      secondName: props.rows!.secondName,
      phone: props.rows!.phone,
      address: props.rows!.address,
      burial: props.rows!.burial,
      comment: props.rows!.comment,
      createdAt: props.rows!.createdAt ? props.rows!.createdAt.toLocaleString(dateLocale) : "",
    },
  ];
});
</script>
