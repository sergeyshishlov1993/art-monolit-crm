import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// Склейка классов Tailwind без конфликтов (стандартный helper shadcn-vue)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
