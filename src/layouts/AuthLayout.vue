<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <q-page class="auth row justify-center items-center q-pa-md">
        <q-card class="auth__card q-pa-lg">
          <div class="column items-center q-mb-lg">
            <IconLogo class="auth__logo q-mb-md" />
            <div class="auth__name">ART Monolit <span>CRM</span></div>
            <div class="text-muted q-mt-xs">Войдите в систему</div>
          </div>

          <q-form class="column q-gutter-y-sm" @submit.prevent="loginUser">
            <q-input
              v-model="name"
              label="Имя пользователя"
              type="text"
              outlined
              lazy-rules
              :rules="[validateUser]"
            >
              <template #prepend><q-icon name="person" /></template>
            </q-input>
            <q-input
              v-model="password"
              label="Пароль"
              :type="showPassword ? 'text' : 'password'"
              outlined
              lazy-rules
              :rules="[validatePassword]"
            >
              <template #prepend><q-icon name="lock" /></template>
              <template #append>
                <q-icon
                  :name="showPassword ? 'visibility_off' : 'visibility'"
                  class="cursor-pointer"
                  @click="showPassword = !showPassword"
                />
              </template>
            </q-input>
            <q-btn
              type="submit"
              label="Войти"
              unelevated
              color="primary"
             
              no-caps
              class="full-width"
              :loading="loading"
            />
          </q-form>
        </q-card>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useQuasar } from "quasar";
import type { AxiosError } from "axios";
import { login } from "@/services/authService";
import type { ErrorResponse } from "@/types/api";
import IconLogo from "@/assets/icons/IconLogo.vue";

const router = useRouter();
const $q = useQuasar();
const name = ref("");
const password = ref("");
const showPassword = ref(false);
const loading = ref(false);

const validateUser = (val: string) =>
  (!!val && val.length > 2) || "Имя не может быть пустым или меньше 2 символов";

const validatePassword = (val: string) => !!val || "Пароль не может быть пустым";

async function loginUser() {
  loading.value = true;
  try {
    await login(name.value, password.value.toString());
    router.push("/");
  } catch (error) {
    // в catch — ошибка axios; /auth отвечает { error }
    const message = (error as AxiosError<ErrorResponse>).response?.data?.error || "Сервер недоступен";
    $q.notify({ message, color: "negative", icon: "error", position: "top-right" });
  } finally {
    loading.value = false;
  }
}
</script>

<style lang="scss" scoped>
.auth {
  background: var(--bg);
}
.auth__card {
  width: 100%;
  max-width: 400px;
}
.auth__logo {
  width: 48px;
  height: 48px;
}
.auth__name {
  font-size: 20px;
  font-weight: 700;
  span {
    color: var(--gold);
  }
}
</style>
