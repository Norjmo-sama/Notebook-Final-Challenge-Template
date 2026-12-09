//
//  NotesView.swift
//  NotebookiOS
//
//  The main screen: search, PINNED and NOTES sections, + to create, Log out.
//

import SwiftUI
import FirebaseAuth

/// Where the navigation stack can go from the notes screen.
enum NoteRoute: Hashable {
    case new
    case edit(Note)
}

struct NotesView: View {
    var onSignedOut: () -> Void

    @State private var notes: [Note] = []
    @State private var isLoading = true
    @State private var errorMessage: String?
    @State private var pinError: String?
    @State private var search = ""
    @State private var path: [NoteRoute] = []

    // As many columns as fit: 2 on iPhone, more on iPad / landscape
    private let columns = [GridItem(.adaptive(minimum: 150), spacing: 12)]

    // Search (4.4): case-insensitive match on title or content, updated as you type.
    // Then split into sections, so matches stay in their own section. Newest first in each.
    private var query: String { search.trimmingCharacters(in: .whitespaces) }

    private var matches: [Note] {
        guard !query.isEmpty else { return notes }
        return notes.filter {
            $0.title.localizedCaseInsensitiveContains(query) || $0.content.localizedCaseInsensitiveContains(query)
        }
    }

    private var pinnedNotes: [Note] { matches.filter(\.pinned).sorted { $0.updatedAt > $1.updatedAt } }
    private var otherNotes: [Note] { matches.filter { !$0.pinned }.sorted { $0.updatedAt > $1.updatedAt } }

    var body: some View {
        NavigationStack(path: $path) {
            content
                .background(Color(.systemGroupedBackground))
                .navigationTitle("Notes")
                .searchable(text: $search, prompt: "Search notes") // the standard iOS search field
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        Button("Log out", action: logOut)
                            .tint(Theme.brand)
                    }
                    ToolbarItem(placement: .topBarTrailing) {
                        Button {
                            path.append(.new)
                        } label: {
                            Image(systemName: "plus")
                        }
                        .tint(Theme.brand)
                        .accessibilityLabel("New note")
                    }
                }
                .navigationDestination(for: NoteRoute.self) { route in
                    switch route {
                    case .new:
                        NoteEditorView(note: nil)
                    case .edit(let note):
                        NoteEditorView(note: note)
                    }
                }
                // Reloads on first show AND every time you come back from the editor
                .onAppear {
                    Task { await loadNotes() }
                }
        }
    }

    @ViewBuilder
    private var content: some View {
        if isLoading && notes.isEmpty {
            ProgressView("Loading your notes…")
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        } else if let errorMessage, notes.isEmpty {
            ContentUnavailableView {
                Label("Couldn't load notes", systemImage: "exclamationmark.triangle")
            } description: {
                Text(errorMessage)
            } actions: {
                Button("Try again") { Task { await loadNotes() } }
                    .buttonStyle(.bordered)
            }
        } else if notes.isEmpty {
            ContentUnavailableView {
                Label("No notes yet", systemImage: "note.text")
            } description: {
                Text("Create your first note to get started.")
            } actions: {
                Button("New note") { path.append(.new) }
                    .buttonStyle(.borderedProminent)
                    .tint(Theme.brand)
            }
        } else if matches.isEmpty {
            // Search found nothing
            ContentUnavailableView.search(text: query)
        } else {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    if let pinError {
                        Text(pinError)
                            .font(.footnote)
                            .foregroundStyle(.red)
                    }

                    if !query.isEmpty {
                        Text("\(matches.count) matching \(matches.count == 1 ? "note" : "notes")")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    }

                    // PINNED is hidden when there are no pinned notes
                    if !pinnedNotes.isEmpty {
                        section("PINNED", notes: pinnedNotes)
                    }
                    if !otherNotes.isEmpty {
                        section("NOTES", notes: otherNotes)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
                .padding(.bottom, 20)
            }
            .refreshable { await loadNotes() } // pull down to refresh
        }
    }

    private func section(_ title: String, notes: [Note]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(.caption.weight(.semibold))
                .tracking(1)
                .foregroundStyle(.secondary)

            LazyVGrid(columns: columns, alignment: .leading, spacing: 12) {
                ForEach(notes) { note in
                    NoteCard(
                        note: note,
                        onOpen: { path.append(.edit(note)) },
                        onTogglePin: { togglePin(note) }
                    )
                }
            }
        }
    }

    private func loadNotes() async {
        isLoading = true
        defer { isLoading = false }
        do {
            notes = try await NotesAPI.listNotes()
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    /// Pin button on a card (4.3): move the note right away, then save it through the API.
    private func togglePin(_ note: Note) {
        let before = notes
        pinError = nil
        if let index = notes.firstIndex(where: { $0.id == note.id }) {
            notes[index].pinned.toggle()
        }
        Task {
            do {
                let saved = try await NotesAPI.setPinned(id: note.id, !note.pinned)
                if let index = notes.firstIndex(where: { $0.id == saved.id }) {
                    notes[index] = saved
                }
            } catch {
                notes = before // undo if saving failed
                pinError = error.localizedDescription
            }
        }
    }

    private func logOut() {
        do {
            try Auth.auth().signOut()
            onSignedOut()
        } catch {
            errorMessage = "Couldn't log out."
        }
    }
}
