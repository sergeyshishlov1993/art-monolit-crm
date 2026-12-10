// Аватар-кружок с первой буквой имени: цвет стабильный для одного имени (фото клиентов в данных нет)
const colors = ["#1c8fd3", "#c8650f", "#4c9a1f", "#8b5cf6", "#d14b8f", "#14998a", "#b8860b"];

export const initial = (name?: string | null) => (name?.trim()[0] ?? "?").toUpperCase();

export const avatarStyle = (name?: string | null) => {
  const sum = [...(name ?? "")].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return { background: colors[sum % colors.length] };
};
