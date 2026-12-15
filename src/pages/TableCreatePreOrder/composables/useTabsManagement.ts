import { ref, computed } from "vue";
import { useRoute } from "vue-router";
import TabMaterials from "@/components/Block/Tabs/TabMaterials.vue";
import TabTypeWork from "@/components/Block/Tabs/TabTypeWork.vue";
import TabServices from "@/components/Block/Tabs/TabServices.vue";
import TabPreliminaryMockup from "@/components/Block/Tabs/TabPreliminaryMockup.vue";
import type { Ref } from "vue";
import type { CreatePreOrderDataTable } from "./useOrderData";

export function useTabsManagement(
  dataTable: CreatePreOrderDataTable,
  isOrderCreated: Ref<boolean>,
  canBuild: Ref<boolean>, // новый просчёт: «Собрать макет» сохранит его сам
  variant: Ref<number>, // открытый вариант просчёта
  removedMockups: Ref<string[]>, // отмечены на удаление, удалит «Сохранить»
  product: Ref<{ name: string; imageUrl: string } | null | undefined>, // памятник из заявки — миниатюра во вкладке макета
) {
  const currentTab = ref("");
  const route = useRoute();

  const tabs = [
    { name: "Материалы" },
    { name: "Виды работ" },
    { name: "Услуги" },
    { name: "Предварительный макет" },
  ];

  function changeTab(name: string) {
    currentTab.value = name;
  }

  const activeTabComponent = computed(() => {
    switch (currentTab.value) {
      case "Материалы":
        return TabMaterials;
      case "Виды работ":
        return TabTypeWork;
      case "Услуги":
        return TabServices;
      case "Предварительный макет":
        return TabPreliminaryMockup;
      default:
        return null;
    }
  });

  const activeTabProps = computed(() => {
    switch (currentTab.value) {
      case "Материалы":
        return {
          rows: dataTable.rowsMaterials,
          isCreated: isOrderCreated.value,
        };
      case "Виды работ":
        return { rows: dataTable.rowsWorks };
      case "Услуги":
        return { rows: dataTable.rowsServices };
      case "Предварительный макет": // у нового просчёта в адресе заглушка id=id, настоящий — только у сохранённого
        return { preOrderId: isOrderCreated.value ? (route.query.id as string) : undefined, editable: true, canBuild: canBuild.value, variant: variant.value, removed: removedMockups.value, product: product.value };
      default:
        return {};
    }
  });

  return {
    currentTab,
    tabs,
    changeTab,
    activeTabComponent,
    activeTabProps,
  };
}
