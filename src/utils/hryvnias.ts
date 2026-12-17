import { round2 } from "./money";

// Сумма прописью на украинском для счёта и акта: 14000.5 → «чотирнадцять тисяч гривень 50 копійок».
const ONES = ["", "один", "два", "три", "чотири", "п'ять", "шість", "сім", "вісім", "дев'ять"];
const ONES_F = ["", "одна", "дві", ...ONES.slice(3)]; // гривня и тысяча — женского рода
const TEENS = ["десять", "одинадцять", "дванадцять", "тринадцять", "чотирнадцять", "п'ятнадцять", "шістнадцять", "сімнадцять", "вісімнадцять", "дев'ятнадцять"];
const TENS = ["", "", "двадцять", "тридцять", "сорок", "п'ятдесят", "шістдесят", "сімдесят", "вісімдесят", "дев'яносто"];
const HUNDREDS = ["", "сто", "двісті", "триста", "чотириста", "п'ятсот", "шістсот", "сімсот", "вісімсот", "дев'ятсот"];
const GROUPS = [
  ["мільярд", "мільярди", "мільярдів"],
  ["мільйон", "мільйони", "мільйонів"],
  ["тисяча", "тисячі", "тисяч"],
  ["гривня", "гривні", "гривень"],
];

const plural = (n: number, [one, few, many]: string[]) => {
  const tens = n % 100;
  if (tens > 10 && tens < 20) return many;
  return n % 10 === 1 ? one : n % 10 >= 2 && n % 10 <= 4 ? few : many;
};
const triple = (n: number, ones: string[]) => {
  const rest = n % 100;
  const low = rest >= 10 && rest < 20 ? [TEENS[rest - 10]] : [TENS[Math.floor(rest / 10)], ones[rest % 10]];
  return [HUNDREDS[Math.floor(n / 100)], ...low].filter(Boolean);
};

export function hryvniasInWords(sum: number) {
  const kopecks = Math.round(round2(sum) * 100);
  const whole = Math.floor(kopecks / 100);
  const cents = kopecks % 100;
  const words = GROUPS.flatMap((forms, i) => {
    const n = Math.floor(whole / 1000 ** (3 - i)) % 1000;
    if (i === 3) return [...(whole ? triple(n, ONES_F) : ["нуль"]), plural(n, forms)];
    return n ? [...triple(n, i === 2 ? ONES_F : ONES), plural(n, forms)] : [];
  });
  return `${words.join(" ")} ${String(cents).padStart(2, "0")} ${plural(cents, ["копійка", "копійки", "копійок"])}`;
}
