<template>
  <!-- Окно открыто, пока родитель его рендерит (v-if); закрытие — событие changeStateModal -->
  <Dialog :open="true" @update:open="(open) => !open && closeModal()">
    <DialogContent class="sm:max-w-[520px]">
      <DialogHead
        :icon="props.tab === 'rowsMaterials' ? PackagePlus : AddSquare"
        :title="props.tab === 'rowsMaterials' ? $t('Новый материал') : $t('Новая позиция')"
      />

      <div v-if="props.tab === 'rowsMaterials'" class="grid grid-cols-1 gap-x-4 gap-y-[18px] sm:grid-cols-2">
        <FormField id="mw-name" :label="$t('Название')" :icon="Tag" class="sm:col-span-2">
          <Input id="mw-name" v-model="newWarehouseItem.name as string" />
        </FormField>
        <FormField id="mw-length" :label="$t('Длина')" :icon="Ruler">
          <Input id="mw-length" v-numeric v-model="newWarehouseItem.length" />
        </FormField>
        <FormField id="mw-width" :label="$t('Ширина')" :icon="Ruler">
          <Input id="mw-width" v-numeric v-model="newWarehouseItem.width" />
        </FormField>
        <FormField id="mw-thickness" :label="$t('Толщина')" :icon="Ruler">
          <Input id="mw-thickness" v-numeric v-model="newWarehouseItem.thickness" />
        </FormField>
        <FormField id="mw-quantity" :label="$t('Количество')" :icon="Hashtag">
          <Input id="mw-quantity" v-numeric v-model.number="newWarehouseItem.quantity as string | number" />
        </FormField>
        <FormField id="mw-price" :label="$t('Цена')" :icon="Wallet" class="sm:col-span-2">
          <Input id="mw-price" v-numeric v-model.number="newWarehouseItem.price as string | number" />
        </FormField>
      </div>

      <div v-else class="flex flex-col gap-[18px]">
        <FormField v-if="props.tab === 'typeWork'" id="mi-parent" :label="$t('Расположение')" :icon="MapPoint">
          <Select v-model="newItem.parentTitle">
            <SelectTrigger id="mi-parent" class="w-full"><SelectValue :placeholder="$t('Выберите')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in ['На стелі', 'На плиті']" :key="opt" :value="opt">{{ opt }}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
        <FormField id="mi-name" :label="$t('Название материала/услуги')" :icon="Tag">
          <Input id="mi-name" v-model="newItem.name as string" />
        </FormField>
        <FormField id="mi-price" :label="$t('Цена')" :icon="Wallet">
          <Input id="mi-price" v-numeric v-model.number="newItem.price as string | number" />
        </FormField>
      </div>

      <DialogFooter>
        <Button variant="ghost" @click="closeModal">{{ $t("Отмена") }}</Button>
        <Button :disabled="props.tab === 'rowsMaterials' && !canSaveMaterial" @click="createCell"><Save />{{ $t("Сохранить") }}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { AddSquare, Hashtag, MapPoint, PackagePlus, Ruler, Save, Tag, Wallet } from "@/lib/icons";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DialogHead from "@/components/base/DialogHead.vue";
import FormField from "@/components/Block/Form/FormField.vue";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { quantity } from "@/utils/money";

// Поля окна (v-model.number на нечисле — строку)
type ModalItem = { name?: string | null; price?: number | string | null; parentTitle?: string };
type ModalWarehouseItem = {
  name?: string | null;
  length?: string;
  width?: string;
  thickness?: string;
  quantity?: number | string | null;
  isCreatedMenedger?: boolean;
  price?: number | string | null;
};

const emit = defineEmits<{
  changeStateModal: [value: boolean];
  create: [item: Record<string, unknown>, state: boolean, id: string | undefined];
}>();
const props = defineProps<{
  tab?: string;
  id?: string;
}>();

const newItem = ref<ModalItem>({
  name: "",
  price: 0,
});
const newWarehouseItem = ref<ModalWarehouseItem>({
  name: "",
  length: "",
  width: "",
  thickness: "",
  quantity: 1,
  isCreatedMenedger: true,
  price: 0,
});
const canSaveMaterial = computed(() => !!newWarehouseItem.value.name?.trim() && quantity(newWarehouseItem.value.quantity) > 0);

const createCell = () => {
  if (props.tab === "rowsMaterials") {
    if (!canSaveMaterial.value) return;
    emit("create", { ...newWarehouseItem.value, name: newWarehouseItem.value.name!.trim() }, false, props.id);
    return;
  }
  emit(
    "create",
    newItem.value,
    false,
    props.id
  );
};
const closeModal = () => {
  emit("changeStateModal", false);
};
</script>
