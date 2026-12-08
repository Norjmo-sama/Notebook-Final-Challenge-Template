import type { Note } from "@/lib/notesApi";

type NoteCardProps = {
  note: Note;
  onSelect: (note: Note) => void;
};

/** One note in the grid: title plus a short preview of the content. Click to open it. */
export default function NoteCard({ note, onSelect }: NoteCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(note)}
      className="flex w-full flex-col rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#3443d6]/40"
    >
      <h3 className="truncate text-sm font-semibold text-gray-900">{note.title}</h3>
      {/* line-clamp limits the preview to 4 lines, then shows "…" */}
      <p className="mt-2 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-gray-600">
        {note.content || <span className="italic text-gray-400">No content</span>}
      </p>
    </button>
  );
}
