"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Note } from "@/lib/notesApi";
import { colorHex, DEFAULT_NOTE_COLOR, NOTE_COLORS, type NoteColor } from "@/lib/noteColors";

export type NoteEditorValues = {
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
};

type NoteEditorProps = {
  note: Note | null;
  saving: boolean;
  deleting: boolean;
  error: string;
  onSave: (values: NoteEditorValues) => void;
  onDelete: () => void;
  onClose: () => void;
};

export default function NoteEditor({ note, saving, deleting, error, onSave, onDelete, onClose }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [color, setColor] = useState<NoteColor>(note?.color ?? DEFAULT_NOTE_COLOR);
  const [pinned, setPinned] = useState(note?.pinned ?? false);
  const [titleError, setTitleError] = useState("");
  const busy = saving || deleting;

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [busy, onClose]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError("Title is required.");
      return;
    }
    setTitleError("");
    onSave({ title: title.trim(), content, color, pinned });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
      onClick={() => !busy && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-heading"
        className="relative w-full max-w-md rounded-2xl p-5 shadow-xl transition-colors"
        style={{ backgroundColor: colorHex(color) }}
      >
        <h2 id="editor-heading" className="sr-only">
          {note ? "Edit note" : "New note"}
        </h2>

        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-600 shadow-sm hover:bg-gray-100"
        >
          ✕
        </button>

        <label htmlFor="note-title" className="block text-xs font-semibold text-gray-800">
          Title
        </label>
        <input
          id="note-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          autoFocus
          aria-invalid={titleError ? true : undefined}
          className={`mt-1 w-full rounded-lg border bg-white/80 px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-[#3443d6]/30 ${
            titleError ? "border-red-600" : "border-black/10"
          }`}
        />
        {titleError && <p className="mt-1 text-xs text-red-600">{titleError}</p>}

        <label htmlFor="note-content" className="mt-4 block text-xs font-semibold text-gray-800">
          Note
        </label>
        <textarea
          id="note-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={7}
          className="mt-1 w-full resize-y rounded-lg border border-black/10 bg-white/80 px-3 py-2 text-sm leading-relaxed text-gray-800 outline-none focus:ring-2 focus:ring-[#3443d6]/30"
        />

        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2" role="radiogroup" aria-label="Color">
            <span className="mr-1 text-xs font-semibold text-gray-800">Color</span>
            {NOTE_COLORS.map((option) => {
              const selected = option.id === color;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={option.label}
                  title={option.label}
                  onClick={() => setColor(option.id)}
                  className={`h-6 w-6 rounded-full border transition ${
                    selected
                      ? "border-gray-900 ring-2 ring-gray-900 ring-offset-2"
                      : "border-black/15 hover:scale-110"
                  }`}
                  style={{ backgroundColor: option.hex }}
                />
              );
            })}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gray-800">
            Pinned
            <button
              type="button"
              role="switch"
              aria-checked={pinned}
              aria-label="Pinned"
              onClick={() => setPinned(!pinned)}
              className={`relative h-5 w-9 rounded-full transition-colors ${pinned ? "bg-[#3443d6]" : "bg-gray-400"}`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                  pinned ? "left-4.5" : "left-0.5"
                }`}
              />
            </button>
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between">
          {note ? (
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
            >
              {deleting ? "Deleting…" : "Delete note"}
            </button>
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-lg border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#3443d6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2b38b8] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
