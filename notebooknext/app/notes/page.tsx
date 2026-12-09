"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { createNote, deleteNote, listNotes, updateNote, type Note } from "@/lib/notesApi";
import NoteCard from "../components/NoteCard";
import NoteEditor from "../components/NoteEditor";

/** What the editor pop-up is showing: nothing, a new note, or an existing note. */
type EditorState = { open: false } | { open: true; note: Note | null };

export default function NotesPage() {
  const router = useRouter();
  const { user, checking } = useRequireAuth();

  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [editor, setEditor] = useState<EditorState>({ open: false });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editorError, setEditorError] = useState("");

  // Get this user's notes from the API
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

  function openEditor(note: Note | null) {
    setEditorError("");
    setEditor({ open: true, note });
  }

  function closeEditor() {
    setEditor({ open: false });
  }

  async function handleSave(title: string, content: string) {
    if (!editor.open) return;
    setSaving(true);
    setEditorError("");
    try {
      if (editor.note) {
        await updateNote(editor.note._id, { title, content });
      } else {
        await createNote({ title, content });
      }
      closeEditor();
      await loadNotes(); // show the change right away
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : "Couldn't save the note.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editor.open || !editor.note) return;
    // Deleting requires confirmation (3.4)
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

  async function handleLogout() {
    await signOut(auth);
    router.replace("/");
  }

  if (checking) {
    return <main className="flex min-h-screen items-center justify-center bg-gray-100 text-gray-500">Loading…</main>;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Image src="/pocket-notebook-logo.svg" alt="" width={22} height={22} />
            <h1 className="font-semibold text-gray-900">Pocket Notebook</h1>
          </div>
          <div className="flex items-center gap-2">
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
        {loading ? (
          <p className="py-20 text-center text-gray-500">Loading your notes…</p>
        ) : loadError ? (
          <div className="py-20 text-center">
            <p className="text-red-600">{loadError}</p>
            <button
              onClick={loadNotes}
              className="mt-4 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-gray-50"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <h2 className="mb-3 text-xs font-semibold tracking-wide text-gray-500">NOTES</h2>
            {notes.length === 0 ? (
              // Empty state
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
            ) : (
              // As many columns as fit: 1 on phones, up to 5 on wide screens
              <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] items-start gap-3">
                {notes.map((note) => (
                  <NoteCard key={note._id} note={note} onSelect={openEditor} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {editor.open && (
        <NoteEditor
          // key makes the form reset when a different note is opened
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
