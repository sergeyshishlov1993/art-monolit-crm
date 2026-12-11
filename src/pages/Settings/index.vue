<script setup lang="ts">
import { onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { fetchSettings, saveSettings } from "@/services/ownerPanel";
import type { BotName, Settings } from "@/services/ownerPanel";

// Настройки владельца. Токены ботов не показываются целиком: пустое поле — оставить как есть.
const BOTS: { name: BotName; label: string }[] = [
  { name: "orders", label: "Новые заказы" },
  { name: "status", label: "Статусы заказов" },
  { name: "warehouse", label: "Склад" },
];

const settings = ref<Settings | null>(null);
const tokens = ref<Record<BotName, string>>({ status: "", orders: "", warehouse: "" });
const chatIds = ref("");
const prompt = ref("");
const stuckDays = ref(7);
const reasons = ref(""); // причины отказа, по строке
const saving = ref(false);
const reasonList = () => reasons.value.split("\n").map((s) => s.trim()).filter(Boolean);

async function load() {
  settings.value = await fetchSettings();
  tokens.value = { status: "", orders: "", warehouse: "" };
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
    });
    toast.success("Настройки сохранены");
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
    <p v-if="!settings" class="text-muted-foreground text-sm">Загружаем…</p>
    <form v-else class="grid gap-5 xl:grid-cols-2" @submit.prevent="save">
      <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4">
        <h3 class="font-medium">Telegram-боты</h3>
        <label v-for="b in BOTS" :key="b.name" class="flex flex-col gap-1.5 text-sm">
          <span class="flex justify-between gap-2">
            {{ b.label }}
            <span class="text-muted-foreground text-xs">{{ settings.tokens[b.name] ? `сейчас ${settings.tokens[b.name]}` : "не задан" }}</span>
          </span>
          <Input v-model="tokens[b.name]" type="password" autocomplete="off" placeholder="Новый токен от @BotFather — пусто, чтобы не менять" />
        </label>
        <label class="flex flex-col gap-1.5 text-sm">
          Кому слать уведомления (ID чатов)
          <Input v-model="chatIds" placeholder="Например: 123456789, -1001234567890" />
          <span class="text-muted-foreground text-xs">
            Через запятую. Пока список пуст, уведомления получит любой, кто напишет боту /start. Когда список задан, чужому чату бот
            ответит его ID — его можно добавить сюда.
          </span>
        </label>
      </section>

      <section class="bg-card flex flex-col gap-3 rounded-2xl border p-4">
        <div class="flex items-center justify-between gap-2">
          <h3 class="font-medium">Мастер-промт ИИ-фото</h3>
          <Button type="button" variant="ghost" size="sm" :disabled="prompt === settings.defaultMasterPrompt" @click="prompt = settings.defaultMasterPrompt">
            Сбросить к стандартному
          </Button>
        </div>
        <Textarea v-model="prompt" rows="12" maxlength="4000" class="flex-1" />
        <span class="text-muted-foreground text-xs">
          Сцена, погода, размеры — для каждой генерации. Лучше писать по-английски. Описание менеджера, фото участка и аксессуары
          добавляются к нему сами.
        </span>
      </section>

      <section class="bg-card flex flex-col gap-4 rounded-2xl border p-4">
        <h3 class="font-medium">Заказы и просчёты</h3>
        <label class="flex flex-col gap-1.5 text-sm">
          Заказ «застрял», если дольше, дней, в одном статусе
          <Input v-model.number="stuckDays" type="number" min="1" max="365" class="w-28" />
          <span class="text-muted-foreground text-xs">Список — в «Аналитике», каждое утро — в бот «Статусы заказов».</span>
        </label>
        <label class="flex flex-col gap-1.5 text-sm">
          Причины отказа по просчёту
          <Textarea v-model="reasons" rows="6" />
          <span class="text-muted-foreground text-xs">По одной в строке. Пусто — стандартный список.</span>
        </label>
      </section>

      <div class="flex justify-end xl:col-span-2">
        <Button type="submit" :disabled="saving">{{ saving ? "Сохраняем…" : "Сохранить" }}</Button>
      </div>
    </form>
  </div>
</template>
