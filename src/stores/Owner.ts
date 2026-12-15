import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { toast } from "vue-sonner";
import axios from "axios";
import { ApiUrl } from "@/services/api";
import type { TableColumn } from "@/types/table";
import type {
  OwnerCreateRoleRequest,
  OwnerCreateRoleResponse,
  OwnerCreateStoreRequest,
  OwnerCreateStoreResponse,
  OwnerCreateUserRequest,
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
import { tr } from "@/i18n";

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
  phone?: string | null;
  createdAt: Date;
  isCreated: boolean;
  isChanged: boolean;
}
export type StoreTableRow = StoreRow | NewStoreRow;

export const useOwner = defineStore("owner", () => {
  const columnsUser = ref<TableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: tr("Номер"),
      align: "left",
      field: "accountNumber",
      sortable: true,
      style: "width: 50px",
    },
    {
      name: "name",
      align: "left",
      label: tr("Имя пользователя"),
      field: "name",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "password",
      align: "left",
      label: tr("Пароль"),
      field: "password",
      style: "width: 50px",
    },

    {
      name: "address",
      align: "left",
      label: tr("Адрес"),
      field: "address",
      style: "width: 100px",
    },

    {
      name: "role",
      align: "left",
      label: tr("Роль"),
      field: "role",
      style: "width: 100px",
    },

    {
      name: "createdAt",
      label: tr("Дата"),
      align: "left",
      field: (row: UserTableRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
      style: "width: 100px",
    },

    {
      name: "delete",
      label: tr("Действия"),
      align: "left",
      field: "delete",
      style: "width: 50px",
    },
  ]);
  const columnRols = ref<TableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: tr("Номер"),
      align: "left",
      field: "accountNumber",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "name",
      align: "left",
      label: tr("Роль"),
      field: "name",
      sortable: true,
      style: "width: 100px",
    },

    {
      name: "arrival",
      align: "left",
      label: tr("Приход"),
      field: "arrival",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "calculation",
      align: "left",
      label: tr("Просчет"),
      field: "calculation",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "orders",
      align: "left",
      label: tr("Заказы"),
      field: "orders",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "can_write_orders",
      align: "left",
      label: tr("Может вносить заказы"),
      field: "can_write_orders",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "can_delete_orders",
      align: "left",
      label: tr("Архивация и отмена заказов"),
      field: "can_delete_orders",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "defective",
      align: "left",
      label: tr("Брак"),
      field: "defective",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "materials",
      align: "left",
      label: tr("Расходники"),
      field: "materials",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "warehouse",
      align: "left",
      label: tr("Склад"),
      field: "warehouse",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "docs_dev",
      align: "left",
      label: tr("Документация разработчика"),
      field: "docs_dev",
      sortable: true,
      style: "width: 50px",
    },

    {
      name: "createdAt",
      label: tr("Дата"),
      align: "left",
      field: (row: RoleRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
      style: "width: 100px",
    },

    {
      name: "delete",
      label: tr("Действия"),
      align: "left",
      field: "delete",
      style: "width: 50px",
    },
  ]);
  const columnStores = ref<TableColumn[]>([
    {
      name: "accountNumber",
      required: true,
      label: tr("Номер"),
      align: "left",
      field: "accountNumber",
      sortable: true,
      style: "width: 50px",
    },
    {
      name: "name",
      align: "left",
      label: tr("Адрес магазина"),
      field: "name",
      sortable: true,
      style: "width: 50px",
    },
    {
      name: "phone",
      align: "left",
      label: tr("Телефон для клиентов"),
      field: "phone",
      style: "width: 50px",
    },

    {
      name: "createdAt",
      label: tr("Дата"),
      align: "left",
      field: (row: StoreTableRow) => new Date(row.createdAt).getTime(),
      sortable: true,
      format: (val: number) => formatDate(val),
      style: "width: 100px",
    },

    {
      name: "delete",
      label: tr("Действия"),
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

  function formatDate(dateString: string | number | Date) {
    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }

  const notifyCreated = (message: string) =>
    toast.success(message);

  // Создание из окна: после успеха перечитываем список, ошибку показывает общий перехватчик axios.
  async function createUser(data: OwnerCreateUserRequest) {
    try {
      await axios.post<OwnerCreateUserResponse>(`${ApiUrl}/owner/create-user`, data);
      notifyCreated(tr("Пользователь создан !"));
      await getAllUsers();
      return true;
    } catch (err) {
      console.error("Error creating user:", err);
      return false;
    }
  }
  async function createRole(data: OwnerCreateRoleRequest) {
    try {
      await axios.post<OwnerCreateRoleResponse>(`${ApiUrl}/owner/create-role-with-permissions`, data);
      notifyCreated(tr("Роль успешно создана !"));
      await getAllRows();
      return true;
    } catch (err) {
      console.error("Error creating role:", err);
      return false;
    }
  }
  async function createStore(data: OwnerCreateStoreRequest) {
    try {
      await axios.post<OwnerCreateStoreResponse>(`${ApiUrl}/owner/create-store`, data);
      notifyCreated(tr("Магазин добавлен!"));
      await getAllStores();
      return true;
    } catch (err) {
      console.error("Error creating store:", err);
      return false;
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

        toast.success(tr("Роль успешно изменина !"));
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

        toast.success(tr("Удалено !"));
      } catch (error) {
        console.error("Error deleting role:", error);
      }
    } else {
      rowsRole.value = rowsRole.value.filter((r) => r !== row);
    }
  }
  // Разлогинить на всех устройствах; свой текущий сеанс бэк оставляет
  async function endSessions(row: UserTableRow) {
    try {
      await axios.delete(`${ApiUrl}/owner/user-sessions/${row.id}`);
      toast.success(tr("Сеансы завершены"));
    } catch (error) {
      console.error("Error ending sessions:", error);
    }
  }
  async function handleDeleteUser(row: UserTableRow) {
    if (row.id && !row.isCreated) {
      try {
        await axios.delete<OwnerDeleteUserResponse>(`${ApiUrl}/owner/delete-user/${row.id}`);
        rowsUser.value = rowsUser.value.filter((r) => r.id !== row.id);
        toast.success(tr("Удалено !"));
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
        toast.success(tr("Удалено !"));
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

      toast.success(tr("Пользователь обновлен !"));

      return response.data;
    } catch (err) {
      console.error("Error updating user:", err);
    }
  }

  async function updateStore(row: StoreTableRow) {
    try {
      const response = await axios.put<OwnerUpdateStoreResponse>(
        `${ApiUrl}/owner/update-store/${row.id}`,
        {
          name: row.name,
          phone: row.phone ?? null,
        }
      );

      toast.success(tr("Адрес магазина обновлен !"));

      return response.data;
    } catch (err) {
      console.error("Error updating store:", err);
    }
  }

  return {
    columnsUser,
    columnRols,
    columnStores,
    createRole,
    createUser,
    createStore,
    endSessions,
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
