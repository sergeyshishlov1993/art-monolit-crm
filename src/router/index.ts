import { createRouter, createWebHistory } from "vue-router";
import TableOrders from "../pages/TableOrders/index.vue";
import HelloPage from "../pages/HelloPage/index.vue";
import MainLayout from "@/layouts/MainLayout.vue";
import { usePermissionStore } from "@/stores/PermissionStore";
import AuthLayout from "@/layouts/AuthLayout.vue";

// Поля meta, которые читает beforeEach
declare module "vue-router" {
  interface RouteMeta {
    requiresPermission?: string;
    ownerOnly?: boolean;
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL || "/"),

  routes: [
    {
      path: "/",
      component: MainLayout,
      children: [
        {
          path: "",
          component: HelloPage,
          name: "Hello",
        },

        {
          path: "/orders",
          component: TableOrders,
          name: "orders",
          meta: { requiresPermission: "orders" },
        },

        {
          path: "/create",
          name: "orders-create",
          component: () => import("../pages/TableCreateOrder/index.vue"),
          meta: { requiresPermission: "can_write_orders" },
        },

        {
          path: "/read-order",
          name: "readOrder",
          component: () => import("../pages/TableReadOrder/index.vue"),
          meta: { requiresPermission: "orders" },
        },

        {
          path: "/owner",
          name: "owner",
          component: () => import("../pages/TableOwner/index.vue"),
          meta: { ownerOnly: true },
        },

        {
          path: "/calculate",
          name: "calculate",
          component: () =>
            import("../pages/TablePreOrdersCalculation/index.vue"),
          meta: { requiresPermission: "calculation" },
        },

        {
          path: "/order-estimation",
          name: "calculate-create",
          component: () => import("../pages/TableCreatePreOrder/index.vue"),
          meta: { requiresPermission: "calculation" },
        },

        {
          path: "/warehouse",
          name: "warehouse",
          component: () => import("../pages/TableWarehouse/index.vue"),
          meta: { requiresPermission: "warehouse" },
        },

        {
          path: "/arrival",
          name: "arrival",
          component: () => import("../pages/TableArrival/index.vue"),
          meta: { requiresPermission: "arrival" },
        },

        {
          path: "/defective",
          name: "defective",
          component: () => import("../pages/TableDefective/index.vue"),
          meta: { requiresPermission: "defective" },
        },

        {
          path: "/materials",
          name: "materials",
          component: () => import("../pages/TableMaterials/index.vue"),
          meta: { requiresPermission: "materials" },
        },
      ],
    },

    {
      path: "/login",
      component: AuthLayout,
      children: [
        {
          path: "",
          name: "login",
          component: () => import("@/pages/Auth/index.vue"),
        },
      ],
    },
  ],
});

router.beforeEach((to) => {
  const permissionStore = usePermissionStore();

  if (to.name === "login") return true;
  if (!localStorage.getItem("accessToken")) return "/login";
  if (to.name === "Hello" && permissionStore.isOwner) return "/owner";
  if (to.meta.ownerOnly && !permissionStore.isOwner) return "/";
  // Без права записи заказ открывается на просмотр (с тем же id в query).
  if (to.name === "orders-create" && !permissionStore.hasPermission("can_write_orders")) {
    return { name: "readOrder", query: to.query };
  }
  if (to.meta.requiresPermission && !permissionStore.hasPermission(to.meta.requiresPermission)) return "/";
  return true;
});

export default router;
