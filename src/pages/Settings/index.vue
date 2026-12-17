<script setup lang="ts">
import { onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchSettings, saveSettings } from "@/services/ownerPanel";
import type { BotName, Company, Settings } from "@/services/ownerPanel";
import { tr } from "@/i18n";

// Настройки владельца. Токены ботов не показываются целиком: пустое поле — оставить как есть.
const BOTS: { name: BotName; label: string }[] = [
  { name: "orders", label: tr("Новые заказы") },
  { name: "status", label: tr("Статусы заказов") },
  { name: "warehouse", label: tr("Склад") },
  { name: "client", label: tr("Для клиентов (статус заказа)") },
];

const settings = ref<Settings | null>(null);
const EMPTY_TOKENS: Record<BotName, string> = { status: "", orders: "", warehouse: "", client: "" };
const tokens = ref({ ...EMPTY_TOKENS });
const clientPhone = ref("");
const clientSite = ref("");
const EMPTY_COMPANY: Company = { name: "", code: "", iban: "", bank: "", tax: "" };
const company = ref({ ...EMPTY_COMPANY });
const COMPANY_FIELDS: { key: keyof Company; label: string; placeholder: string }[] = [
  { key: "name", label: tr("Название ФОП или ТОВ"), placeholder: "ФОП …" },
  { key: "code", label: tr("Код ЕГРПОУ или РНОКПП"), placeholder: "" },
  { key: "tax", label: tr("Налоги"), placeholder: "платник ПДВ / без ПДВ" },
  { key: "iban", label: "IBAN", placeholder: "UA…" },
  { key: "bank", label: tr("Банк"), placeholder: "" },
];
const chatIds = ref("");
const prompt = ref("");
const stuckDays = ref(7);
const reasons = ref(""); // причины отказа, по строке
const saving = ref(false);
const reasonList = () => reasons.value.split("\n").map((s) => s.trim()).filter(Boolean);

async function load() {
  settings.value = await fetchSettings();
  tokens.value = { ...EMPTY_TOKENS };
  clientPhone.value = settings.value.clientPhone;
  clientSite.value = settings.value.clientSite;
  company.value = { ...settings.value.company };
  chatIds.value = settings.value.allowedChatIds;
  prompt.value = settings.value.masterPrompt;
  stuckDays.value = settings.value.stuckDays;
  reasons.value = settings.value.rejectReasons.join("\n");
}
onMounted(() => load().catch((error) => console.error("Ошибка загрузки настроек:", error)));

async function save() {
  if (!settings.value) return;
  const changedTokens = Object.fromEntries(Object.entries(tokens.value).filter(([, v]) => v.trim()));
  saving.value = true;
  try {
    await saveSettings({
      ...(Object.keys(changedTokens).length && { tokens: changedTokens }),
      ...(chatIds.value !== settings.value.allowedChatIds && { allowedChatIds: chatIds.value }),
      ...(prompt.value !== settings.value.masterPrompt && { masterPrompt: prompt.value }),
      ...(Number(stuckDays.value) !== settings.value.stuckDays && { stuckDays: Number(stuckDays.value) }),
      ...(reasonList().join("\n") !== settings.value.rejectReasons.join("\n") && { rejectReasons: reasonList() }),
      ...(clientPhone.value !== settings.value.clientPhone && { clientPhone: clientPhone.value }),
      ...(clientSite.value !== settings.value.clientSite && { clientSite: clientSite.value }),
      company: company.value,
    });
    toast.success(tr("Настройки сохранены"));
    await load();
  } catch (error) {
    console.error("Ошибка сохранения настроек:", error); // текст ошибки показывает общий перехватчик
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="page">
    <p v-if="!settings" class="text-muted-foreground text-sm">{{ $t("Загружаем…") }}</p>
    <form v-else class="grid grid-cols-1 gap-5 xl:grid-cols-2" @submit.prevent="save">
      <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4">
        <h3 class="font-medium">{{ $t("Telegram-боты") }}</h3>
        <label v-for="b in BOTS" :key="b.name" class="flex flex-col gap-1.5 text-sm">
          <span class="flex justify-between gap-2">
            {{ b.label }}
            <span class="text-muted-foreground text-xs">{{ settings.tokens[b.name] ? $t("сейчас {0}", [settings.tokens[b.name]]) : $t("не задан") }}</span>
          </span>
          <Input v-model="tokens[b.name]" type="password" autocomplete="off" :placeholder="$t('Новый токен от @BotFather — пусто, чтобы не менять')" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm">
          {{ $t("Кому слать уведомления (ID чатов)") }}
          <Input v-model="chatIds" :placeholder="$t('Например: 123456789, -1001234567890')" />
          <span class="text-muted-foreground text-xs">
            {{ $t("Через запятую. Пока список пуст, уведомления получит любой, кто напишет боту /start. Когда список задан, чужому чату бот ответит его ID — его можно добавить сюда. Бота «Для клиентов» список не касается: на него подписываются клиенты по кнопке на странице заказа.") }}
          </span>
        </label>
      </section>

      <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-medium">{{ $t("Мастер-промт ИИ-фото") }}</h3>
          <Button type="button" variant="ghost" size="sm" :disabled="prompt === settings.defaultMasterPrompt" @click="prompt = settings.defaultMasterPrompt">
            {{ $t("Сбросить к стандартному") }}
          </Button>
        </div>
        <Textarea v-model="prompt" rows="12" maxlength="4000" class="flex-1" />
        <span class="text-muted-foreground text-xs">
          {{ $t("Сцена, погода, размеры — для каждой генерации. Лучше писать по-английски. Описание менеджера, фото участка и аксессуары добавляются к нему сами.") }}
        </span>
      </section>

      <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4">
        <h3 class="font-medium">{{ $t("Заказы и просчёты") }}</h3>
        <label class="flex flex-col gap-1.5 text-sm">
          {{ $t("Заказ «застрял», если дольше, дней, в одном статусе") }}
          <Input v-model.number="stuckDays" type="number" min="1" max="365" class="w-28" />
          <span class="text-muted-foreground text-xs">{{ $t("Список — в «Аналитике», каждое утро — в бот «Статусы заказов».") }}</span>
        </label>
        <label class="flex flex-col gap-1.5 text-sm">
          {{ $t("Причины отказа по просчёту") }}
          <Textarea v-model="reasons" rows="6" />
          <span class="text-muted-foreground text-xs">{{ $t("По одной в строке. Пусто — стандартный список.") }}</span>
        </label>
      </section>

      <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4">
        <h3 class="font-medium">{{ $t("Страница клиента по ссылке") }}</h3>
        <label class="flex flex-col gap-1.5 text-sm">
          {{ $t("Общий телефон для связи") }}
          <Input v-model="clientPhone" type="tel" maxlength="40" placeholder="+380 67 000 00 00" />
          <span class="text-muted-foreground text-xs">
            {{ $t("Клиент видит телефон магазина своего заказа («Владелец» → «Магазины»). Этот номер — для магазинов без своего телефона. Пусто — не показывается.") }}
          </span>
        </label>
        <label class="flex flex-col gap-1.5 text-sm">
          {{ $t("Сайт") }}
          <Input v-model="clientSite" type="url" maxlength="200" placeholder="https://art-monolit.com.ua" />
          <span class="text-muted-foreground text-xs">{{ $t("Пусто — art-monolit.com.ua. Адрес магазина берётся из заказа.") }}</span>
        </label>
      </section>

      <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4 xl:col-span-2">
        <h3 class="font-medium">{{ $t("Реквизиты для счёта и акта") }}</h3>
        <!-- На широком экране — три поля в ряд, ниже два длинных -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <label
            v-for="(f, i) in COMPANY_FIELDS"
            :key="f.key"
            class="flex flex-col gap-1.5 text-sm"
            :class="[i === 0 && 'sm:col-span-2', i < 3 ? 'xl:col-span-2' : 'xl:col-span-3']"
          >
            {{ f.label }}
            <Input v-model="company[f.key]" maxlength="200" :placeholder="f.placeholder" />
          </label>
        </div>
        <span class="text-muted-foreground text-xs">{{ $t("Печатаются в документах на украинском, как вы их ввели. Вместо пустого поля в документе будет линия, чтобы вписать от руки.") }}</span>
      </section>

      <div class="flex justify-end xl:col-span-2">
        <Button type="submit" :disabled="saving">{{ saving ? $t("Сохраняем…") : $t("Сохранить") }}</Button>
      </div>
    </form>
  </div>
</template>
