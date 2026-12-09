import { createApp } from "vue";
import { createPinia } from "pinia";
import { Quasar, Notify, Dialog } from "quasar";

import "quasar/src/css/index.sass";
import "@quasar/extras/material-symbols-rounded/material-symbols-rounded.css";
import "@tabler/icons-webfont/dist/tabler-icons-300.min.css";

import "./assets/css/main.css";
import langRu from "quasar/lang/ru";

import App from "./App.vue";
import router from "./router";
import AppTable from "@/components/Ui/AppTable.vue";
import { initTheme } from "@/services/theme";
import { iconMapFn } from "@/services/icons";

const app = createApp(App);

app.use(Quasar, {
  plugins: { Notify, Dialog },
  lang: langRu,
  config: {
    notify: { position: "top-right", timeout: 2500, progress: true },
  },
});

// Иконки по обычным Material-именам ("add", "search", ...) рисуются Tabler.
app.config.globalProperties.$q.iconMapFn = iconMapFn;

initTheme();
app.use(createPinia());
app.component("AppTable", AppTable);

import "@/services/http";

app.use(router).mount("#app");
