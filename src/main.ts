import { createApp } from "vue";
import { createPinia } from "pinia";

import "vue-sonner/style.css";
import "./assets/css/main.css";

import { i18n, locale, trData } from "@/i18n";
import App from "./App.vue";
import router from "./router";
import AppTable from "@/components/base/AppTable.vue";
import { numeric } from "@/directives/numeric";
import { initTheme } from "@/services/theme";

const app = createApp(App);

initTheme();
document.documentElement.lang = locale;
app.use(i18n);
app.config.globalProperties.$td = trData;
app.use(createPinia());
app.component("AppTable", AppTable);
app.directive("numeric", numeric);

import "@/services/http";

app.use(router).mount("#app");
