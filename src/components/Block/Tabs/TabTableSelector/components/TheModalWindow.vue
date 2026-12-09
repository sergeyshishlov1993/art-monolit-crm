<template>
  <div class="modal" @click="closeModal">
    <article class="modal-container" @click.stop>
      <header class="modal-container-header">
        <button class="icon-button" @click="closeModal">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="24"
            height="24"
          >
            <path fill="none" d="M0 0h24v24H0z" />
            <path
              fill="currentColor"
              d="M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"
            />
          </svg>
        </button>
      </header>

      <section
        class="modal-container-body rtf"
        v-if="props.tab === 'rowsMaterials'"
      >
        <q-input
          v-model="newWarehouseItem.name"
          label="Название"
          outlined
          clearable
          @click.stop
        />

        <q-input
          v-model="newWarehouseItem.length"
          label="Длина"
          outlined
          @click.stop
        />

        <q-input
          v-model="newWarehouseItem.width"
          label="Ширина"
          outlined
          @click.stop
        />

        <q-input
          v-model="newWarehouseItem.thickness"
          label="Толщина"
          outlined
          @click.stop
        />

        <q-input
          v-model.number="newWarehouseItem.quantity"
          type="text"
          label="Количество"
          outlined
          clearable
          @click.stop
        />

        <q-input
          v-model.number="newWarehouseItem.price"
          label="Цена"
          type="text"
          outlined
          @click.stop
        />
      </section>

      <section class="modal-container-body rtf" v-else>
        <div @click.stop>
          <q-select
            v-if="props.tab === 'typeWork'"
            v-model="newItem.parentTitle"
            :options="['На стелі', 'На плиті']"
            label="Расположение"
            outlined
          />
        </div>

        <q-input
          v-model="newItem.name"
          label="Название материала/услуги"
          outlined
          clearable
        />
        <q-input
          v-model.number="newItem.price"
          label="Цена"
          type="text"
          outlined
        />
      </section>

      <footer class="modal-container-footer">
        <button class="button is-ghost" @click="resetForm">Отмена</button>
        <button class="button is-primary" @click="createCell">Сохранить</button>
      </footer>
    </article>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

// Поля окна (q-input: clearable даёт null, v-model.number на нечисле — строку); после «Отмена» объект сбрасывается в {}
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

const emit = defineEmits<{ changeStateModal: [value: boolean] }>();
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
  quantity: 0,
  isCreatedMenedger: true,
  price: 0,
});

const createCell = () => {
  emit(
    "create",
    props.tab === "rowsMaterials" ? newWarehouseItem.value : newItem.value,
    // @ts-expect-error -- баг, рантайм не меняем: create нет в defineEmits, TS видит только changeStateModal (слушатель @create родителя всё равно вызывается)
    false,
    props.id
  );
};
const closeModal = () => {
  emit("changeStateModal", false);
};
const resetForm = () => {
  if (props.tab === "rowsMaterials") newWarehouseItem.value = {};
  else newItem.value = {};
};
</script>

<style lang="scss" scoped>
.modal {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
}

.modal-container {
  max-height: 90vh;
  width: 480px;
  margin: 0 auto;
  background: var(--surface);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);

  @media (max-width: 600px) {
    width: 90%;
  }
}

.modal-container-header {
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: flex-end;
}

.modal-container-body {
  padding: 20px 24px;
  overflow-y: auto;
}

.rtf {
  display: flex;
  flex-direction: column;
  gap: 16px;

  > :empty {
    display: none;
  }
}

.modal-container-footer {
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  border-top: 1px solid var(--border);
  gap: 8px;
}

.button {
  padding: 8px 16px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease;

  &.is-ghost:hover,
  &.is-ghost:focus {
    background: var(--surface-2);
  }

  &.is-primary {
    background: var(--q-primary);
    color: #fff;

    &:hover,
    &:focus {
      filter: brightness(1.08);
    }
  }
}

.icon-button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  transition: background 0.15s ease;

  svg {
    width: 22px;
    height: 22px;
  }

  &:hover,
  &:focus {
    background: var(--surface-2);
    color: var(--text);
  }
}
</style>
