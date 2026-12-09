import type { Note } from "@/lib/notesApi";
import { colorHex } from "@/lib/noteColors";
import PinIcon from "./PinIcon";

type NoteCardProps = {
  note: Note;
  onSelect: (note: Note) => void;
  onTogglePin: (note: Note) => void;
};

export default function NoteCard({ note, onSelect, onTogglePin }: NoteCardProps) {
  return (
    <div
      className="relative rounded-xl shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      style={{ backgroundColor: colorHex(note.color) }}
    >
      <button
        type="button"
        onClick={() => onSelect(note)}
        className="flex w-full flex-col rounded-xl p-3 pr-10 text-left focus:outline-none focus:ring-2 focus:ring-[#3443d6]/40"
      >
        <h3 className="truncate text-sm font-semibold text-gray-900">{note.title}</h3>
        <p className="mt-2 line-clamp-4 whitespace-pre-line text-xs leading-relaxed text-gray-700">
          {note.content || <span className="italic text-gray-500">No content</span>}
        </p>
      </button>


      <button
        type="button"
        onClick={() => onTogglePin(note)}
        aria-pressed={note.pinned}
        aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
        title={note.pinned ? "Unpin" : "Pin"}
        className={`absolute right-2 top-2 rounded-full p-1.5 hover:bg-black/10 focus:outline-none focus:ring-2 focus:ring-[#3443d6]/40 ${
          note.pinned ? "text-gray-900" : "text-gray-500"
        }`}
      >
        <PinIcon filled={note.pinned} />
      </button>
    </div>
  );
}
