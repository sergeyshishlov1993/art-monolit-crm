import { ref } from "vue";

// Правило поля: true — ок, строка — текст ошибки
type Rule = () => true | string;

// Проверка полей как у q-input lazy-rules: ошибка видна после ухода из поля или после проверки всей формы,
// дальше пересчитывается на лету. Общая для заказа и просчёта.
export function useFormRules<K extends string>(rules: Record<K, Rule>) {
  const touched = ref<Partial<Record<K, boolean>>>({});

  const error = (key: K) => {
    if (!touched.value[key]) return undefined;
    const result = rules[key]();
    return result === true ? undefined : result;
  };
  const touch = (key: K) => ((touched.value as Partial<Record<K, boolean>>)[key] = true);
  // Подсветить поля и вернуть, всё ли заполнено верно
  const validate = (keys = Object.keys(rules) as K[]) => {
    keys.forEach(touch);
    return keys.every((key) => rules[key]() === true);
  };

  return { error, touch, validate };
}

// Маска телефона +380(##)-###-##-##: в поле и в модели — отформатированная строка, как у q-input mask
export function maskPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (value.startsWith("+380") || (digits.length > 9 && digits.startsWith("380"))) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  if (!digits) return "";
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)];
  let result = `+380(${parts[0]}`;
  if (digits.length > 2) result += `)-${parts[1]}`;
  if (digits.length > 5) result += `-${parts[2]}`;
  if (digits.length > 7) result += `-${parts[3]}`;
  return result;
}

export const phoneRegex = /^\+380\(\d{2}\)-\d{3}-\d{2}-\d{2}$/;
