import { auth } from "./firebase";

/** A note as the NestJS API returns it. */
export type Note = {
  _id: string;
  owner: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
};

export type NoteInput = {
  title: string;
  content: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Calls the API with the logged-in user's Firebase ID token.
 * Throws an Error with a readable message if the response isn't OK.
 */
async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("You're not logged in.");

  const token = await user.getIdToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    // NestJS errors look like { message: string | string[], statusCode }
    const body = await response.json().catch(() => null);
    const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
    throw new Error(message || `Request failed (${response.status})`);
  }

  // 204 No Content (delete) has no body
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const listNotes = () => apiFetch<Note[]>("/notes");

export const getNote = (id: string) => apiFetch<Note>(`/notes/${id}`);

export const createNote = (input: NoteInput) =>
  apiFetch<Note>("/notes", { method: "POST", body: JSON.stringify(input) });

export const updateNote = (id: string, input: NoteInput) =>
  apiFetch<Note>(`/notes/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteNote = (id: string) => apiFetch<void>(`/notes/${id}`, { method: "DELETE" });
