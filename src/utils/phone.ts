// Ссылки для связи с клиентом по номеру из заказа или просчёта. Неполный номер — null.
export function contactLinks(phone: string | null | undefined) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) digits = `38${digits}`;
  if (digits.length < 11 || digits.length > 15) return null;
  return {
    call: `tel:+${digits}`,
    Telegram: `https://t.me/+${digits}`,
    Viber: `viber://chat?number=%2B${digits}`,
    WhatsApp: `https://wa.me/${digits}`,
  };
}
