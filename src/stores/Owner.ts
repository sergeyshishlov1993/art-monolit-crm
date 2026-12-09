import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useQuasar } from "quasar";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { QTableColumn } from "quasar";
import type {
  OwnerCreateRoleResponse,
  OwnerCreateStoreResponse,
  OwnerCreateUserResponse,
  OwnerDeleteRoleResponse,
  OwnerDeleteStoreResponse,
  OwnerDeleteUserResponse,
  OwnerPermission,
  OwnerRole,
  OwnerRolesResponse,
  OwnerStoresResponse,
  OwnerUpdateRolePermissionsRequest,
  OwnerUpdateRolePermissionsResponse,
  OwnerUpdateStoreResponse,
  OwnerUpdateUserResponse,
  OwnerUser,
  OwnerUsersResponse,
  Store,
} from "@/types/api";

// Вариант магазина для q-select: «Все магазины» (id: null) + магазины с бэка
export type StoreOption = { id: string | null; name: string | null };

// Пометки строк, которые ставит UI
type RowFlags = { accountNumber?: number; isCreated?: boolean; isChanged?: boolean };

// Пользователь с бэка; password вводится в таблице
type UserRow = OwnerUser & RowFlags & { password?: string };
// Новая строка из addRowUser, ещё не сохранённая
interface NewUserRow {
  id: string;
  accountNumber: number;
  name: string;
  password: string;
  address: string;
  role: string;
  roles?: undefined; // ролей у новой строки нет — TabUsers читает roles?.[0]
  createdAt: Date;
  isCreated: boolean;
  isChanged: boolean;
}
export type UserTableRow = UserRow | NewUserRow;
// Строка пользователя + роль, выбранная в q-select (не выбрана — undefined)
type UserRowWithRole = UserTableRow & { selectedRoleId?: string | null };

// Роль: id/name/createdAt + флаги прав по Permission.key (getAllRows, addRowRole)
export type RoleRow = RowFlags & {
  id: string;
  name: string | null;
  createdAt: string | Date;
  [permissionKey: string]: unknown;
};

// Магазин с бэка или новая строка из addRowStores
type StoreRow = Store & RowFlags;
interface NewStoreRow {
  id: string;
  accountNumber: number;
  name: string;
  createdAt: Date;
  isCreated: boolean;
  isChanged: boolean;
}
export type StoreTableRow = StoreRow | NewStoreRow;

export const useOwner = defineStore("owner", () => {
  const $q = useQuasar();
  const columnsUser = ref<QTableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: "Номер",
      align: "left",
      field: "accountNumber",
      sortable: true,
      style: "width: 50px",
    },
    {
      name: "name",
      align: "left",
      label: "Имя пользователя",
      field: "name",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "password",
      align: "left",
      label: "Пароль",
      field: "password",
      style: "width: 50px",
    },

    {
      name: "address",
      align: "left",
      label: "Адрес",
      field: "address",
      style: "width: 100px",
    },

    {
      name: "role",
      align: "left",
      label: "Роль",
      field: "role",
      style: "width: 100px",
    },

    {
      name: "createdAt",
      label: "Дата",
      align: "left",
      field: (row: UserTableRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
      style: "width: 100px",
    },

    {
      name: "delete",
      label: "Действия",
      align: "left",
      field: "delete",
      style: "width: 50px",
    },
  ]);
  const columnRols = ref<QTableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: "Номер",
      align: "left",
      field: "accountNumber",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "name",
      align: "left",
      label: "Роль",
      field: "name",
      sortable: true,
      style: "width: 100px",
    },

    {
      name: "arrival",
      align: "left",
      label: "Приход",
      field: "arrival",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "calculation",
      align: "left",
      label: "Просчет",
      field: "calculation",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "orders",
      align: "left",
      label: "Заказы",
      field: "orders",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "can_write_orders",
      align: "left",
      label: "Может вносить заказы",
      field: "can_write_orders",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "defective",
      align: "left",
      label: "Брак",
      field: "defective",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "materials",
      align: "left",
      label: "Расходники",
      field: "materials",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "warehouse",
      align: "left",
      label: "Склад",
      field: "warehouse",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "createdAt",
      label: "Дата",
      align: "left",
      field: (row: RoleRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
      style: "width: 100px",
    },

    {
      name: "delete",
      label: "Действия",
      align: "left",
      field: "delete",
      style: "width: 50px",
    },
  ]);
  const columnStores = ref<QTableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: "Номер",
      align: "left",
      field: "accountNumber",
      sortable: true,
      style: "width: 50px",
    },
    {
      name: "name",
      align: "left",
      label: "Адрес магазина",
      field: "name",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "createdAt",
      label: "Дата",
      align: "left",
      field: (row: StoreTableRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
      style: "width: 100px",
    },

    {
      name: "delete",
      label: "Действия",
      align: "left",
      field: "delete",
      style: "width: 50px",
    },
  ]);
  const rowsUser = ref<UserTableRow[]>([]);
  const rowsRole = ref<RoleRow[]>([]);
  const rowsStores = ref<StoreTableRow[]>([]);
  const formattedRoles = rowsRole.value.map((role) => {
    // rowsRole здесь всегда пуст — колбэк не вызывается; permissions у RoleRow нет
    const permissions = (role.permissions as OwnerPermission[]).reduce<Record<string, boolean>>((acc, perm) => {
      acc[perm.key as string] = true; // key: null станет ключом "null", как и раньше
      return acc;
    }, {});

    return {
      id: role.id,
      name: role.name,
      ...permissions,
    };
  });
  const optionsRole = ref<OwnerRole[]>([]);

  const storeOptions = computed<StoreOption[]>(() => [
    { id: null, name: "Все магазины" },
    ...rowsStores.value.map((store) => ({
      id: store.id,
      name: store.name,
    })),
  ]);

  function addRowRole() {
    rowsRole.value.push({
      id: crypto.randomUUID(),
      accountNumber: rowsRole.value.length + 1,
      name: "",
      arrival: false,
      calculation: false,
      orders: false,
      can_write_orders: false,
      defective: false,
      materials: false,
      warehouse: false,
      createdAt: new Date(),
      isCreated: true,
      isChanged: false,
    });
  }
  function addRowUser() {
    rowsUser.value.push({
      id: crypto.randomUUID(),
      accountNumber: rowsUser.value.length + 1,
      name: "",
      password: "",
      address: "",
      role: "",
      createdAt: new Date(),
      isCreated: true,
      isChanged: false,
    });
  }
  function addRowStores() {
    rowsStores.value.push({
      id: crypto.randomUUID(),
      accountNumber: rowsStores.value.length + 1,
      name: "",
      createdAt: new Date(),
      isCreated: true,
      isChanged: false,
    });
  }

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }

  async function createUserAssignRole(row: UserRowWithRole) {
    try {
      const response = await axios.post<OwnerCreateUserResponse>(`${ApiUrl}/owner/create-user`, {
        name: row.name,
        password: row.password,
        roleId: row.selectedRoleId,
        address: row.address,
      });

      $q.notify({
        message: "Пользователь создан !",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });

      const idx = rowsUser.value.findIndex((el) => el.id === row.id);
      rowsUser.value[idx].isCreated = false;
      rowsUser.value[idx].isChanged = false;

      return response.data;
    } catch (err) {
      console.error("Error creating role:", err);
      // @ts-expect-error -- error нигде не объявлен: в рантайме ReferenceError, поведение не меняем
      error.value = err.response?.data?.error || "Unknown error occurred";

    }
  }
  async function createRoleWithPermissions(row: RoleRow, permissionIds: string[]) {
    try {
      const response = await axios.post<OwnerCreateRoleResponse>(
        `${ApiUrl}/owner/create-role-with-permissions`,
        {
          name: row.name,
          permissionIds,
        }
      );

      $q.notify({
        message: "Роль успешно создана !",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });

      const idx = rowsRole.value.findIndex((el) => el.id === row.id);
      rowsRole.value[idx].isCreated = false;
      rowsRole.value[idx].isChanged = false;

      return response.data;
    } catch (err) {
      console.error("Error creating role:", err);
      // @ts-expect-error -- error нигде не объявлен: в рантайме ReferenceError, поведение не меняем
      error.value = err.response?.data?.error || "Unknown error occurred";

    }
  }
  async function createStore(row: StoreTableRow) {
    try {
      const response = await axios.post<OwnerCreateStoreResponse>(`${ApiUrl}/owner/create-store`, {
        name: row.name,
      });

      $q.notify({
        message: "Магазин добавлен!",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });

      const idx = rowsStores.value.findIndex((el) => el.id === row.id);
      rowsStores.value[idx].isCreated = false;
      rowsStores.value[idx].isChanged = false;

      return response.data;
    } catch (err) {
      console.error("Error creating role:", err);
      // @ts-expect-error -- error нигде не объявлен: в рантайме ReferenceError, поведение не меняем
      error.value = err.response?.data?.error || "Unknown error occurred";

    }
  }
  async function getAllUsers() {
    try {
      const response = await axios.get<OwnerUsersResponse>(`${ApiUrl}/owner/users`);

      rowsUser.value = response.data;
    } catch (error) {
      console.error("error", error);
    }
  }

  async function getAllRows() {
    try {
      const response = await axios.get<OwnerRolesResponse>(`${ApiUrl}/owner/roles`);

      rowsRole.value = response.data.map((role) => {
        const permissions = role.permissions.reduce<Record<string, boolean>>((acc, perm) => {
          acc[perm.key as string] = true; // key: null станет ключом "null", как и раньше
          return acc;
        }, {});

        const isRoleExists = optionsRole.value.some(
          (optRole) => optRole.id === role.id
        );
        if (!isRoleExists) {
          optionsRole.value.push(role);
        }

        return {
          id: role.id,
          name: role.name,
          createdAt: role.createdAt,
          ...permissions,
        };
      });
    } catch (error) {
      console.error("error", error);
    }
  }

  async function getAllStores() {
    try {
      const response = await axios.get<OwnerStoresResponse>(`${ApiUrl}/owner/stores`);

      rowsStores.value = response.data.stores;
    } catch (error) {
      console.error("error", error);
    }
  }

  // permissionKey — массив ключей прав (TabRolePermission → getPermissionIds)
  async function handleCheckboxChange(permissionKey: string[], row: RoleRow) {
    try {
      const value = row[permissionKey as unknown as string]; // массив как ключ: JS приводит его к строке "a,b"
      if (row.isCreated) {
      } else {
        await axios.put<OwnerUpdateRolePermissionsResponse>(`${ApiUrl}/owner/update-role-permissions`, {
          roleId: row.id,
          permissionIds: permissionKey,
          value, // расхождение с бэком: value бэк не читает
        } satisfies OwnerUpdateRolePermissionsRequest & { value: unknown });

        $q.notify({
          message: "Роль успешно изменина !",
          color: "positive",
          icon: "check_circle",
          position: "top-right",
          timeout: 2500,
        });
      }
    } catch (error) {
      console.error("Error updating permission:", error);
    }
  }
  async function handleDeleteRole(row: RoleRow) {
    if (row.id && !row.isCreated) {
      try {
        await axios.delete<OwnerDeleteRoleResponse>(`${ApiUrl}/owner/delete-role/${row.id}`);
        rowsRole.value = rowsRole.value.filter((r) => r.id !== row.id);

        $q.notify({
          message: "Удалено !",
          color: "positive",
          icon: "check_circle",
          position: "top-right",
          timeout: 2500,
        });
      } catch (error) {
        console.error("Error deleting role:", error);
      }
    } else {
      rowsRole.value = rowsRole.value.filter((r) => r !== row);
    }
  }
  async function handleDeleteUser(row: UserTableRow) {
    if (row.id && !row.isCreated) {
      try {
        await axios.delete<OwnerDeleteUserResponse>(`${ApiUrl}/owner/delete-user/${row.id}`);
        rowsUser.value = rowsUser.value.filter((r) => r.id !== row.id);
        $q.notify({
          message: "Удалено !",
          color: "positive",
          icon: "check_circle",
          position: "top-right",
          timeout: 2500,
        });
      } catch (error) {
        console.error("Error deleting role:", error);
      }
    } else {
      rowsUser.value = rowsUser.value.filter((r) => r !== row);
    }
  }

  async function handleDeleteStores(row: StoreTableRow) {
    if (row.id && !row.isCreated) {
      try {
        await axios.delete<OwnerDeleteStoreResponse>(`${ApiUrl}/owner/delete-store/${row.id}`);
        rowsStores.value = rowsStores.value.filter((r) => r.id !== row.id);
        $q.notify({
          message: "Удалено !",
          color: "positive",
          icon: "check_circle",
          position: "top-right",
          timeout: 2500,
        });
      } catch (error) {
        console.error("Error deleting role:", error);
      }
    } else {
      rowsStores.value = rowsStores.value.filter((r) => r !== row);
    }
  }
  async function updateUser(row: UserRowWithRole) {
    try {
      const response = await axios.put<OwnerUpdateUserResponse>(
        `${ApiUrl}/owner/update-user/${row.id}`,
        {
          name: row.name,
          // Пустой пароль не отправляем — бэк оставит старый.
          password: row.password || undefined,
          roleId: row.selectedRoleId,
          address: row.address,
        }
      );

      $q.notify({
        message: "Пользователь обновлен !",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });

      return response.data;
    } catch (err) {
      console.error("Error creating role:", err);
      // @ts-expect-error -- error нигде не объявлен: в рантайме ReferenceError, поведение не меняем
      error.value = err.response?.data?.error || "Unknown error occurred";

    }
  }

  async function updateStore(row: StoreTableRow) {
    try {
      const response = await axios.put<OwnerUpdateStoreResponse>(
        `${ApiUrl}/owner/update-store/${row.id}`,
        {
          name: row.name,
        }
      );

      $q.notify({
        message: "Адрес магазина обновлен !",
        color: "positive",
        icon: "check_circle",
        position: "top-right",
        timeout: 2500,
      });

      return response.data;
    } catch (err) {
      console.error("Error creating role:", err);
      // @ts-expect-error -- error нигде не объявлен: в рантайме ReferenceError, поведение не меняем
      error.value = err.response?.data?.error || "Unknown error occurred";

    }
  }

  return {
    addRowUser,
    addRowRole,
    addRowStores,
    columnsUser,
    columnRols,
    columnStores,
    createRoleWithPermissions,
    createUserAssignRole,
    createStore,
    formatDate,
    formattedRoles,
    getAllUsers,
    getAllRows,
    getAllStores,
    handleCheckboxChange,
    handleDeleteRole,
    handleDeleteStores,
    handleDeleteUser,
    optionsRole,
    rowsUser,
    rowsRole,
    rowsStores,
    updateUser,
    updateStore,
    storeOptions,
  };
});
