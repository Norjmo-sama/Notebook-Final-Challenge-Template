"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Note } from "@/lib/notesApi";

type NoteEditorProps = {
  /** The note being edited, or null when creating a new one */
  note: Note | null;
  saving: boolean;
  deleting: boolean;
  error: string;
  onSave: (title: string, content: string) => void;
  onDelete: () => void;
  onClose: () => void;
};

/** Pop-up editor shown over the notes grid: Title, Note, and Delete / Cancel / Save. */
export default function NoteEditor({ note, saving, deleting, error, onSave, onDelete, onClose }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [titleError, setTitleError] = useState("");
  const busy = saving || deleting;

  // Close with the Escape key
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
    onSave(title.trim(), content);
  }

  return (
    // Dark overlay; clicking it closes the editor
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
      onClick={() => !busy && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()} // clicks inside the card don't close it
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-heading"
        className="relative w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
      >
        <h2 id="editor-heading" className="sr-only">
          {note ? "Edit note" : "New note"}
        </h2>

        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
        >
          ✕
        </button>

        <label htmlFor="note-title" className="block text-xs font-semibold text-gray-700">
          Title
        </label>
        <input
          id="note-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          autoFocus
          aria-invalid={titleError ? true : undefined}
          className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:ring-2 focus:ring-[#3443d6]/30 ${
            titleError ? "border-red-600" : "border-gray-300"
          }`}
        />
        {titleError && <p className="mt-1 text-xs text-red-600">{titleError}</p>}

        <label htmlFor="note-content" className="mt-4 block text-xs font-semibold text-gray-700">
          Note
        </label>
        <textarea
          id="note-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={8}
          className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm leading-relaxed text-gray-800 outline-none focus:ring-2 focus:ring-[#3443d6]/30"
        />

        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between">
          {/* Delete only exists for a saved note */}
          {note ? (
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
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
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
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
