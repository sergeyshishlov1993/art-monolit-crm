import { createApp } from "vue";
import { createPinia } from "pinia";

import "vue-sonner/style.css";
import "./assets/css/main.css";

import App from "./App.vue";
import router from "./router";
import AppTable from "@/components/base/AppTable.vue";
import { numeric } from "@/directives/numeric";
import { initTheme } from "@/services/theme";

const app = createApp(App);

initTheme();
app.use(createPinia());
app.component("AppTable", AppTable);
app.directive("numeric", numeric);

import "@/services/http";

app.use(router).mount("#app");
