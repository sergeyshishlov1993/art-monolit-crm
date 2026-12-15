import { ref, computed } from "vue";
import TabCustomer from "../components/Tabs/TabCustomer.vue";
import TabMaterials from "../components/Tabs/TabMaterials.vue";
import TabTypeWork from "../components/Tabs/TabTypeWork.vue";
import TabServices from "../components/Tabs/TabServices.vue";
import TabDead from "../components/Tabs/TabDead.vue";
import TabPhotos from "@/components/Block/Tabs/TabPhotos/index.vue";
import TabPhoto from "@/components/Block/Tabs/TabPhotos/components/TabPhoto.vue";
import TabPreliminaryMockup from "@/components/Block/Tabs/TabPreliminaryMockup.vue";
import type { ReadOrderDataTable } from "./useOrderData";

export function useOrderTabs(dataTable: ReadOrderDataTable, preOrderId: () => string | null | undefined, variants: () => number[] | null | undefined) {
  const currentTab = ref("Заказчик");

  const activeTabComponent = computed(() => {
    switch (currentTab.value) {
      case "Заказчик":
        return TabCustomer;
      case "Материалы":
        return TabMaterials;
      case "Умерший":
        return TabDead;
      case "Виды работ":
        return TabTypeWork;
      case "Услуги":
        return TabServices;
      case "Фото":
        return TabPhotos;
      case "Макет":
        return TabPhoto;
      case "Предварительный макет":
        return TabPreliminaryMockup;
      default:
        return null;
    }
  });

  const activeTabProps = computed(() => {
    switch (currentTab.value) {
      case "Заказчик":
        return { rows: dataTable.rowsCustomer };
      case "Умерший":
        return { rows: dataTable.rowsDead };
      case "Материалы":
        return { rows: dataTable.rowsMaterials };
      case "Виды работ":
        return { rows: dataTable.rowsWorks };
      case "Услуги":
        return { rows: dataTable.rowsServices };
      case "Фото":
        return { rows: dataTable.rowsPhotos };
      case "Предварительный макет":
        return { preOrderId: preOrderId(), variants: variants() };
      case "Макет": // просмотр: только смотреть и скачивать
        return { type: "mockups", rows: dataTable.rowsPhotos.mockups ?? [], canWrite: false };
      default:
        return {};
    }
  });

  function changeTab(name: string) {
    currentTab.value = name;
  }

  return {
    currentTab,
    activeTabComponent,
    activeTabProps,
    changeTab,
  };
}
