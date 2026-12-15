import axios from "axios";
import { ApiUrl } from "@/services/api";

// Колокольчик: уведомления текущего пользователя.
export interface AppNotification {
  id: string;
  type: "callback" | "stuck" | "opened" | "newOrder" | "overdue" | "install";
  title: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}
export interface NotificationList {
  items: AppNotification[];
  unread: number;
}

// Опрос раз в минуту — fetch, не axios: без полосы загрузки и тостов об ошибке сети. Ошибка — null, попробуем позже.
export const pollNotifications = async (): Promise<NotificationList | null> => {
  const res = await fetch(`${ApiUrl}/notifications`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("accessToken")}` },
  }).catch(() => null);
  return res?.ok ? res.json() : null;
};

export const markRead = (ids?: string[]) => axios.put(`${ApiUrl}/notifications/read`, { ids });
export const deleteNotifications = (ids?: string[]) => axios.delete(`${ApiUrl}/notifications`, { data: { ids } });

// Короткий сигнал «пилик» без файла: два тона через Web Audio.
export function beep() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.15);
    });
    setTimeout(() => ctx.close(), 600);
  } catch {
    // браузер не дал звук (нет взаимодействия со страницей) — останется красная цифра
  }
}
