"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRequireAuth } from "@/lib/useRequireAuth";
import {
  createNote,
  deleteNote,
  listNotes,
  removePhoto,
  updateNote,
  uploadPhoto,
  type Note,
} from "@/lib/notesApi";
import NoteCard from "../components/NoteCard";
import NoteEditor, { type NoteEditorValues, type PhotoChange } from "../components/NoteEditor";

type EditorState = { open: false } | { open: true; note: Note | null };

const byUpdatedDesc = (a: Note, b: Note) => b.updatedAt.localeCompare(a.updatedAt);

export default function NotesPage() {
  const router = useRouter();
  const { user, checking } = useRequireAuth();

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [pinError, setPinError] = useState("");
  const [search, setSearch] = useState("");

  const [editor, setEditor] = useState<EditorState>({ open: false });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editorError, setEditorError] = useState("");

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setNotes(await listNotes());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't load notes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadNotes();
  }, [user, loadNotes]);

  const query = search.trim().toLowerCase();
  const { pinnedNotes, otherNotes } = useMemo(() => {
    const matches = query
      ? notes.filter(
          (note) => note.title.toLowerCase().includes(query) || note.content.toLowerCase().includes(query),
        )
      : notes;
    return {
      pinnedNotes: matches.filter((note) => note.pinned).sort(byUpdatedDesc),
      otherNotes: matches.filter((note) => !note.pinned).sort(byUpdatedDesc),
    };
  }, [notes, query]);
  const matchCount = pinnedNotes.length + otherNotes.length;

  function openEditor(note: Note | null) {
    setEditorError("");
    setEditor({ open: true, note });
  }

  function closeEditor() {
    setEditor({ open: false });
  }

  async function handleSave(values: NoteEditorValues, photo: PhotoChange) {
    if (!editor.open) return;
    setSaving(true);
    setEditorError("");

    let saved: Note;
    try {
      saved = editor.note ? await updateNote(editor.note._id, values) : await createNote(values);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : "Couldn't save the note.");
      setSaving(false);
      return;
    }

    try {
      if (photo.type === "set") await uploadPhoto(saved._id, photo.image);
      if (photo.type === "remove") await removePhoto(saved._id);
      closeEditor();
    } catch (err) {
      setEditor({ open: true, note: saved });
      setEditorError(
        `Note saved, but the photo couldn't be updated: ${err instanceof Error ? err.message : "unknown error"}`,
      );
    } finally {
      setSaving(false);
      await loadNotes();
    }
  }

  async function handleDelete() {
    if (!editor.open || !editor.note) return;

    if (!window.confirm(`Delete "${editor.note.title}"? This can't be undone.`)) return;

    setDeleting(true);
    setEditorError("");
    try {
      await deleteNote(editor.note._id);
      closeEditor();
      await loadNotes();
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : "Couldn't delete the note.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleTogglePin(note: Note) {
    setPinError("");
    const before = notes;

    setNotes((current) => current.map((n) => (n._id === note._id ? { ...n, pinned: !note.pinned } : n)));
    try {
      const saved = await updateNote(note._id, { pinned: !note.pinned });
      setNotes((current) => current.map((n) => (n._id === saved._id ? saved : n)));
    } catch (err) {
      setNotes(before);
      setPinError(err instanceof Error ? err.message : "Couldn't update the pin.");
    }
  }

  async function handleLogout() {
    await signOut(auth);
    router.replace("/");
  }

  if (checking) {
    return <main className="flex min-h-screen items-center justify-center bg-gray-100 text-gray-500">Loading…</main>;
  }

  const renderGrid = (list: Note[]) => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] items-start gap-3">
      {list.map((note) => (
        <NoteCard key={note._id} note={note} onSelect={openEditor} onTogglePin={handleTogglePin} />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Image src="/pocket-notebook-logo.svg" alt="" width={22} height={22} />
            <h1 className="font-semibold text-gray-900">Pocket Notebook</h1>
          </div>

          <div className="relative order-last w-full sm:order-0 sm:ml-auto sm:w-72">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes"
              aria-label="Search notes"
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-[#3443d6] focus:ring-2 focus:ring-[#3443d6]/20"
            />
          </div>

          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <button
              onClick={() => openEditor(null)}
              className="rounded-lg bg-[#3443d6] px-3 py-2 text-sm font-semibold text-white hover:bg-[#2b38b8]"
            >
              + New note
            </button>
            <button
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[#3443d6] hover:bg-[#3443d6]/10"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {pinError && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {pinError}
          </p>
        )}

        {loading && notes.length === 0 ? (
          <p className="py-20 text-center text-gray-500">Loading your notes…</p>
        ) : loadError && notes.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-red-600">{loadError}</p>
            <button
              onClick={loadNotes}
              className="mt-4 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50"
            >
              Try again
            </button>
          </div>
        ) : notes.length === 0 ? (
          <>
            <h2 className="mb-3 text-xs font-semibold tracking-wide text-gray-500">NOTES</h2>
            {/* Empty state */}
            <div className="rounded-2xl border-2 border-dashed border-gray-300 px-4 py-14 text-center">
              <p className="text-lg font-semibold text-gray-900">No notes yet</p>
              <p className="mt-1 text-sm text-gray-600">Create your first note to get started.</p>
              <button
                onClick={() => openEditor(null)}
                className="mt-5 rounded-lg bg-[#3443d6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2b38b8]"
              >
                New note
              </button>
            </div>
          </>
        ) : matchCount === 0 ? (
          <div className="py-20 text-center">
            <p className="text-lg font-semibold text-gray-900">No matching notes</p>
            <p className="mt-1 text-sm text-gray-600">Nothing matches &ldquo;{search.trim()}&rdquo;.</p>
            <button
              onClick={() => setSearch("")}
              className="mt-4 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50"
            >
              Clear search
            </button>
          </div>
        ) : (
          <>
            {query && (
              <p className="mb-4 text-sm text-gray-600" aria-live="polite">
                {matchCount} matching {matchCount === 1 ? "note" : "notes"}
              </p>
            )}

            {pinnedNotes.length > 0 && (
              <section className="mb-6">
                <h2 className="mb-3 text-xs font-semibold tracking-wide text-gray-500">PINNED</h2>
                {renderGrid(pinnedNotes)}
              </section>
            )}

            {otherNotes.length > 0 && (
              <section>
                <h2 className="mb-3 text-xs font-semibold tracking-wide text-gray-500">NOTES</h2>
                {renderGrid(otherNotes)}
              </section>
            )}
          </>
        )}
      </main>

      {editor.open && (
        <NoteEditor
          key={editor.note?._id ?? "new"}
          note={editor.note}
          saving={saving}
          deleting={deleting}
          error={editorError}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={closeEditor}
        />
      )}
    </div>
  );
}
