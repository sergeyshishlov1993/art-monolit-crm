<script setup lang="ts">
import { computed } from "vue";
import { Bar } from "vue-chartjs";
import { BarElement, CategoryScale, Chart, Legend, LinearScale, Tooltip } from "chart.js";
import { isDark } from "@/services/theme";

Chart.register(BarElement, CategoryScale, Legend, LinearScale, Tooltip);

// Один ряд столбиков: цвет — первый слот палитры (свой оттенок для тёмной темы), подсказка при наведении.
// danger — второй ряд красным поверх первого (например, неудачные входы); names — подписи рядов для легенды.
const props = defineProps<{
  labels: string[];
  values: number[];
  format: (v: number) => string;
  horizontal?: boolean;
  danger?: { values: number[]; names: [string, string] };
}>();

const data = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      label: props.danger?.names[0],
      data: props.values,
      backgroundColor: isDark.value ? "#338ced" : "#257de0",
      borderRadius: 4,
      borderSkipped: "start" as const,
      maxBarThickness: 28,
    },
    ...(props.danger
      ? [
          {
            label: props.danger.names[1],
            data: props.danger.values,
            backgroundColor: isDark.value ? "#e5484d" : "#dc2626",
            borderRadius: 4,
            borderSkipped: "start" as const,
            maxBarThickness: 28,
          },
        ]
      : []),
  ],
}));

const options = computed(() => {
  const text = isDark.value ? "#8e9196" : "#5f6b67";
  const grid = isDark.value ? "rgb(255 255 255 / 0.07)" : "rgb(15 21 19 / 0.09)";
  const stacked = !!props.danger;
  const value = { stacked, ticks: { color: text, maxTicksLimit: 5, maxRotation: 0, precision: 0, callback: (v: string | number) => props.format(Number(v)) }, grid: { color: grid }, border: { display: false } };
  const category = { stacked, ticks: { color: text }, grid: { display: false }, border: { display: false } };
  return {
    indexAxis: props.horizontal ? ("y" as const) : ("x" as const),
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: stacked, align: "end" as const, labels: { color: text, boxWidth: 10, boxHeight: 10 } },
      tooltip: { mode: stacked ? ("index" as const) : ("nearest" as const), callbacks: { label: (c: { raw: unknown; dataset: { label?: string } }) => (stacked ? `${c.dataset.label}: ` : "") + props.format(Number(c.raw)) } },
    },
    scales: props.horizontal ? { x: { ...value, beginAtZero: true }, y: category } : { x: category, y: { ...value, beginAtZero: true } },
  };
});
</script>

<template>
  <div class="relative" :style="{ height: horizontal ? `${Math.max(120, labels.length * 40)}px` : '260px' }">
    <Bar :data="data" :options="options" />
  </div>
</template>
