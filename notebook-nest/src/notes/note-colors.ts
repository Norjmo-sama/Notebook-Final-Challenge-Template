/** #FCEDB0, blue #CDE1FA, green #CFF0DC, pink #FAD3E1, gray #E4E5E9 */

export const NOTE_COLORS = ['yellow', 'blue', 'green', 'pink', 'gray'] as const;

export type NoteColor = (typeof NOTE_COLORS)[number];

export const DEFAULT_NOTE_COLOR: NoteColor = 'yellow';
