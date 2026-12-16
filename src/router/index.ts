import { createRouter, createWebHistory } from "vue-router";
import TableOrders from "../pages/TableOrders/index.vue";
import HelloPage from "../pages/HelloPage/index.vue";
import MainLayout from "@/layouts/MainLayout.vue";
import { usePermissionStore } from "@/stores/PermissionStore";
import AuthLayout from "@/layouts/AuthLayout.vue";
import { tr } from "@/i18n";

// Поля meta, которые читает beforeEach
declare module "vue-router" {
  interface RouteMeta {
    title?: string;
    parent?: string;
    requiresPermission?: string;
    ownerOnly?: boolean;
    public?: boolean; // открывается без входа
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
          meta: { title: tr("Главная") },
        },

        {
          path: "/orders",
          component: TableOrders,
          name: "orders",
          meta: { title: tr("Заказы"), requiresPermission: "orders" },
        },

        {
          path: "/orders/archive",
          component: TableOrders,
          name: "orders-archive",
          meta: { title: tr("Архив заказов"), parent: "orders", requiresPermission: "orders" },
        },

        {
          path: "/installations",
          name: "installations",
          component: () => import("../pages/Installations/index.vue"),
          meta: { title: tr("Календарь установок"), requiresPermission: "orders" },
        },

        {
          path: "/create",
          name: "orders-create",
          component: () => import("../pages/TableCreateOrder/index.vue"),
          meta: { title: tr("Заказ"), parent: "orders", requiresPermission: "can_write_orders" },
        },

        {
          path: "/read-order",
          name: "readOrder",
          component: () => import("../pages/TableReadOrder/index.vue"),
          meta: { title: tr("Просмотр заказа"), parent: "orders", requiresPermission: "orders" },
        },

        {
          path: "/site-leads",
          name: "site-leads",
          component: () => import("../pages/SiteLeads/index.vue"),
          meta: { title: tr("Заявки с сайта"), requiresPermission: "calculation" },
        },

        {
          path: "/constructor",
          name: "constructor",
          component: () => import("../pages/Constructor/index.vue"),
          meta: { title: tr("Конструктор памятника"), requiresPermission: "can_write_orders" },
        },

        {
          path: "/owner",
          name: "owner",
          component: () => import("../pages/TableOwner/index.vue"),
          meta: { title: tr("Владелец"), ownerOnly: true },
        },

        {
          path: "/analytics",
          name: "analytics",
          component: () => import("../pages/Analytics/index.vue"),
          meta: { title: tr("Аналитика"), ownerOnly: true },
        },

        {
          path: "/logs",
          name: "logs",
          component: () => import("../pages/Logs/index.vue"),
          meta: { title: tr("Журналы"), ownerOnly: true },
        },

        {
          path: "/settings",
          name: "settings",
          component: () => import("../pages/Settings/index.vue"),
          meta: { title: tr("Настройки"), ownerOnly: true },
        },

        {
          path: "/docs",
          component: () => import("../pages/Docs/index.vue"),
          name: "docs",
          meta: { title: tr("Документация") },
        },

        {
          path: "/calculate",
          name: "calculate",
          component: () =>
            import("../pages/TablePreOrdersCalculation/index.vue"),
          meta: { title: tr("Просчёты"), requiresPermission: "calculation" },
        },

        {
          path: "/order-estimation",
          name: "calculate-create",
          component: () => import("../pages/TableCreatePreOrder/index.vue"),
          meta: { title: tr("Просчёт"), parent: "calculate", requiresPermission: "calculation" },
        },

        {
          path: "/warehouse",
          name: "warehouse",
          component: () => import("../pages/TableWarehouse/index.vue"),
          meta: { title: tr("Склад"), requiresPermission: "warehouse" },
        },

        {
          path: "/arrival",
          name: "arrival",
          component: () => import("../pages/TableArrival/index.vue"),
          meta: { title: tr("Приход"), requiresPermission: "arrival" },
        },

        {
          path: "/defective",
          name: "defective",
          component: () => import("../pages/TableDefective/index.vue"),
          meta: { title: tr("Брак"), requiresPermission: "defective" },
        },

        {
          path: "/materials",
          name: "materials",
          component: () => import("../pages/TableMaterials/index.vue"),
          meta: { title: tr("Материалы"), requiresPermission: "materials" },
        },

        {
          path: "/:pathMatch(.*)*",
          name: "notFound",
          component: () => import("../pages/NotFound/index.vue"),
          meta: { title: tr("Страница не найдена") },
        },
      ],
    },

    // Страница клиента по ссылке из заказа — без входа и без меню CRM
    {
      path: "/offer/:token",
      name: "publicOffer",
      component: () => import("../pages/PublicOffer/index.vue"),
      meta: { title: "Пропозиція", public: true },
    },
    {
      path: "/status/:token",
      name: "publicOrder",
      component: () => import("../pages/PublicOrder/index.vue"),
      meta: { title: tr("Статус заказа"), public: true },
    },

    // Страница входа целиком в AuthLayout
    {
      path: "/login",
      name: "login",
      component: AuthLayout,
      meta: { title: tr("Вход") },
    },
  ],
});

const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

router.beforeEach((to) => {
  const permissionStore = usePermissionStore();

  if (to.name === "login" || to.meta.public) return true;
  if (!localStorage.getItem("accessToken")) {
    return to.name === "calculate-create" && isUuid(to.query.siteLeadId)
      ? { name: "login", query: { redirect: `/order-estimation?siteLeadId=${to.query.siteLeadId}` } }
      : "/login";
  }
  if (to.name === "Hello" && permissionStore.isOwner) return "/owner";
  if (to.meta.ownerOnly && !permissionStore.isOwner) return "/";
  // Без права записи заказ открывается на просмотр (с тем же id в query).
  if (to.name === "orders-create" && !permissionStore.hasPermission("can_write_orders")) {
    return { name: "readOrder", query: to.query };
  }
  if (to.meta.requiresPermission && !permissionStore.hasPermission(to.meta.requiresPermission)) return "/";
  return true;
});

// После выкладки в открытой вкладке уже нет файлов старой версии — открываем раздел заново, не чаще раза в 30 секунд
router.onError((_, to) => {
  if (Date.now() - Number(sessionStorage.getItem("reloadedAt")) < 30000) return;
  sessionStorage.setItem("reloadedAt", String(Date.now()));
  location.assign(to.fullPath);
});

export default router;
