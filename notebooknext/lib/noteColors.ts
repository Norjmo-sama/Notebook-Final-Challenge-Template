export const NOTE_COLORS = [
  { id: "yellow", label: "Yellow", hex: "#FCEDB0" },
  { id: "blue", label: "Blue", hex: "#CDE1FA" },
  { id: "green", label: "Green", hex: "#CFF0DC" },
  { id: "pink", label: "Pink", hex: "#FAD3E1" },
  { id: "gray", label: "Gray", hex: "#E4E5E9" },
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number]["id"];

export const DEFAULT_NOTE_COLOR: NoteColor = "yellow";

export function colorHex(color: string | undefined): string {
  return (NOTE_COLORS.find((c) => c.id === color) ?? NOTE_COLORS[0]).hex;
}
