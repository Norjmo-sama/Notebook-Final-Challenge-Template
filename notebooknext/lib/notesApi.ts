import { auth } from "./firebase";
import type { NoteColor } from "./noteColors";

export type Note = {
  _id: string;
  owner: string;
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
  photoId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NoteInput = {
  title: string;
  content: string;
  color: NoteColor;
  pinned: boolean;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("You're not logged in.");

  const token = await user.getIdToken();
  const isJson = typeof options.body === "string";
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(isJson ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message || `Request failed (${response.status})`);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const listNotes = () => apiFetch<Note[]>("/notes");

export const getNote = (id: string) => apiFetch<Note>(`/notes/${id}`);

export const createNote = (input: NoteInput) =>
  apiFetch<Note>("/notes", { method: "POST", body: JSON.stringify(input) });

export const updateNote = (id: string, input: Partial<NoteInput>) =>
  apiFetch<Note>(`/notes/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteNote = (id: string) => apiFetch<void>(`/notes/${id}`, { method: "DELETE" });

export function uploadPhoto(noteId: string, image: Blob) {
  const form = new FormData();
  form.append("photo", image, "photo.jpg");
  return apiFetch<Note>(`/notes/${noteId}/photo`, { method: "POST", body: form });
}

export const removePhoto = (noteId: string) => apiFetch<Note>(`/notes/${noteId}/photo`, { method: "DELETE" });

export const photoUrl = (photoId: string) => `${API_URL}/photos/${photoId}`;
