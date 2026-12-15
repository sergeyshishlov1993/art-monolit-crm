<script setup lang="ts">
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import type { AxiosError } from "axios";
import { Eye, EyeOff, Loader2, Lock, User } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/services/authService";
import type { ErrorResponse } from "@/types/api";
import IconLogo from "@/assets/icons/IconLogo.vue";
import { LOCALES, locale, setLocale, tr, trData } from "@/i18n";

const router = useRouter();
const route = useRoute();
const name = ref("");
const password = ref("");
const showPassword = ref(false);
const loading = ref(false);
const errors = ref<{ name?: string; password?: string }>({});

const validate = () => {
  errors.value = {
    name: name.value.length > 2 ? undefined : tr("Имя не может быть пустым или меньше 2 символов"),
    password: password.value ? undefined : tr("Пароль не может быть пустым"),
  };
  return !errors.value.name && !errors.value.password;
};

async function loginUser() {
  if (!validate()) return;
  loading.value = true;
  try {
    await login(name.value, password.value);
    const redirect = route.query.redirect;
    const leadRoute = typeof redirect === "string" && /^\/order-estimation\?siteLeadId=[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(redirect)
      ? redirect
      : "/";
    router.push(leadRoute);
  } catch (error) {
    // в catch — ошибка axios; /auth отвечает { error }
    toast.error(trData((error as AxiosError<ErrorResponse>).response?.data?.error) || tr("Сервер недоступен"));
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="grid min-h-screen place-items-center p-4">
    <div class="glass relative w-full max-w-[420px] rounded-[24px] p-8">
      <div class="mb-8 flex flex-col items-center gap-3 text-center">
        <span class="grid size-14 place-items-center rounded-2xl bg-black ring-1 ring-white/10">
          <IconLogo class="size-9" />
        </span>
        <div class="text-2xl font-bold tracking-tight">ART Monolit <span class="text-muted-foreground font-medium">CRM</span></div>
        <p class="text-muted-foreground text-sm">{{ $t("Войдите в систему") }}</p>
      </div>

      <form class="flex flex-col gap-4" novalidate @submit.prevent="loginUser">
        <div class="flex flex-col gap-1.5">
          <Label for="login-name">{{ $t("Имя пользователя") }}</Label>
          <div class="relative">
            <User class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input id="login-name" v-model="name" class="h-11 pl-9" autocomplete="username" :aria-invalid="!!errors.name || undefined" />
          </div>
          <p v-if="errors.name" class="text-destructive text-xs">{{ errors.name }}</p>
        </div>

        <div class="flex flex-col gap-1.5">
          <Label for="login-password">{{ $t("Пароль") }}</Label>
          <div class="relative">
            <Lock class="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              id="login-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="h-11 pr-10 pl-9"
              autocomplete="current-password"
              :aria-invalid="!!errors.password || undefined"
            />
            <button
              type="button"
              class="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-md"
              :aria-label="showPassword ? $t('Скрыть пароль') : $t('Показать пароль')"
              @click="showPassword = !showPassword"
            >
              <component :is="showPassword ? EyeOff : Eye" class="size-4" />
            </button>
          </div>
          <p v-if="errors.password" class="text-destructive text-xs">{{ errors.password }}</p>
        </div>

        <Button type="submit" size="lg" class="mt-2 w-full" :disabled="loading">
          <Loader2 v-if="loading" class="animate-spin" />{{ $t("Войти") }}
        </Button>
      </form>

      <div class="mt-6 flex justify-center gap-4 text-sm">
        <button
          v-for="l in LOCALES"
          :key="l.value"
          type="button"
          :lang="l.value"
          :aria-pressed="l.value === locale"
          :class="l.value === locale ? 'font-medium' : 'text-muted-foreground hover:text-foreground'"
          @click="setLocale(l.value)"
        >
          {{ l.label }}
        </button>
      </div>
    </div>
  </div>
</template>
