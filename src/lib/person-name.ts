/** Ported from fitmate-frontend's lib/person-name.ts. */

const LOWERCASE_PARTICLES = new Set(["da", "das", "de", "di", "do", "dos", "du", "e"]);

const WORD = String.raw`\p{L}+(?:['-]\p{L}+)*`;
const FULL_NAME_PATTERN = new RegExp(`^${WORD}(?: ${WORD})+$`, "u");

function titleCaseWord(word: string, index: number): string {
  const lower = word.toLocaleLowerCase("pt-BR");
  if (index > 0 && LOWERCASE_PARTICLES.has(lower)) return lower;
  return lower
    .split(/(['-])/)
    .map((part) => (/\p{L}/u.test(part) ? part.charAt(0).toLocaleUpperCase("pt-BR") + part.slice(1) : part))
    .join("");
}

export function formatNameInput(rawValue: string): string {
  let result = "";
  for (const char of rawValue.replace(/[‘’ʼ]/g, "'")) {
    const previous = result.slice(-1);
    if (/\p{L}/u.test(char)) {
      result += char;
    } else if (char === "-" || char === "'") {
      if (/\p{L}/u.test(previous)) result += char;
    } else if (char === " ") {
      if (previous === "-" || previous === "'") result = result.slice(0, -1);
      if (result !== "" && result.slice(-1) !== " ") result += " ";
    }
  }
  return result
    .split(" ")
    .map((word, index) => (word === "" ? "" : titleCaseWord(word, index)))
    .join(" ");
}

export function normalizeFullName(value: string): string {
  return formatNameInput(value).trim();
}

export function isValidFullName(value: string): boolean {
  return FULL_NAME_PATTERN.test(value);
}
