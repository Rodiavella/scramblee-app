import type { SetTechnique } from "@/types/exercise";

export const SET_NUMBER_SIZE = 28;
export const SET_ROW_GAP = 8;
export const SET_CONTENT_INDENT = SET_NUMBER_SIZE + SET_ROW_GAP;

export function setLabel(rows: { technique: SetTechnique }[], index: number): string {
  if (rows[index].technique === "WARMUP") return "A";
  return String(rows.slice(0, index + 1).filter((row) => row.technique !== "WARMUP").length);
}
