//
//  NotesView.swift
//  NotebookiOS
//
//  The main screen: the user's notes in a grid, + to create, Log out.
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
    @State private var path: [NoteRoute] = []

    // As many columns as fit: 2 on iPhone, more on iPad / landscape
    private let columns = [GridItem(.adaptive(minimum: 150), spacing: 12)]

    var body: some View {
        NavigationStack(path: $path) {
            content
                .background(Color(.systemGroupedBackground))
                .navigationTitle("Notes")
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
        } else {
            ScrollView {
                LazyVGrid(columns: columns, alignment: .leading, spacing: 12) {
                    ForEach(notes) { note in
                        NavigationLink(value: NoteRoute.edit(note)) {
                            NoteCard(note: note)
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
            }
            .refreshable { await loadNotes() } // pull down to refresh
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

    private func logOut() {
        do {
            try Auth.auth().signOut()
            onSignedOut()
        } catch {
            errorMessage = "Couldn't log out."
        }
    }
}
