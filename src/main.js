import { createApp } from "vue";
import { createPinia } from "pinia";
import { Quasar, Notify } from "quasar";

import "quasar/src/css/index.sass";
import "@quasar/extras/material-icons/material-icons.css";

import "./assets/css/main.css";
import langRu from "quasar/lang/ru";

import App from "./App.vue";
import router from "./router";

const app = createApp(App);

app.use(Quasar, {
  plugins: {
    Notify,
  },
  config: {
    notify: { position: "top-right", timeout: 2500, progress: true },
  },
  lang: langRu,
});

const pinia = createPinia();
app.use(pinia);

import "@/services/http";

app.use(router).mount("#app");
