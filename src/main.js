import { createApp } from "vue";
import { createPinia } from "pinia";
import { Quasar, Notify } from "quasar";

import "quasar/src/css/index.sass";
import "@quasar/extras/material-symbols-rounded/material-symbols-rounded.css";

import "./assets/css/main.css";
import langRu from "quasar/lang/ru";

import App from "./App.vue";
import router from "./router";
import AppTable from "@/components/Ui/AppTable.vue";
import { initTheme } from "@/services/theme";

const app = createApp(App);

app.use(Quasar, {
  plugins: { Notify },
  lang: langRu,
  config: {
    notify: { position: "top-right", timeout: 2500, progress: true },
  },
});

// Все иконки — Material Symbols Rounded по обычным именам ("add", "search", ...).
app.config.globalProperties.$q.iconMapFn = (name) =>
  /^[a-z0-9_]+$/.test(name) && !name.startsWith("sym_") ? { cls: "material-symbols-rounded", content: name } : undefined;

initTheme();
app.use(createPinia());
app.component("AppTable", AppTable);

import "@/services/http";

app.use(router).mount("#app");
