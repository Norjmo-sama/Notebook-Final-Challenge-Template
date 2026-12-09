//
//  NoteEditorView.swift
//  NotebookiOS
//
//  Create a new note (note == nil) or edit an existing one.
//

import SwiftUI

struct NoteEditorView: View {
    let note: Note?

    @Environment(\.dismiss) private var dismiss
    @State private var title: String
    @State private var content: String
    @State private var color: NoteColor
    @State private var pinned: Bool
    @State private var isSaving = false
    @State private var isDeleting = false
    @State private var errorMessage: String?
    @State private var showDeleteConfirmation = false

    init(note: Note?) {
        self.note = note
        _title = State(initialValue: note?.title ?? "")
        _content = State(initialValue: note?.content ?? "")
        _color = State(initialValue: note?.color ?? .default)
        _pinned = State(initialValue: note?.pinned ?? false)
    }

    private var isBusy: Bool { isSaving || isDeleting }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                TextField("Title", text: $title, axis: .vertical)
                    .font(.largeTitle.bold())

                // Color and Pinned
                HStack(spacing: 10) {
                    ForEach(NoteColor.allCases) { option in
                        ColorSwatch(option: option, isSelected: option == color) {
                            color = option
                        }
                    }
                    Spacer()
                    Toggle("Pinned", isOn: $pinned)
                        .fixedSize()
                        .tint(Theme.brand)
                }

                if let errorMessage {
                    Text(errorMessage)
                        .font(.footnote)
                        .foregroundStyle(.red)
                }

                // TextEditor has no placeholder, so show one behind it while it's empty
                ZStack(alignment: .topLeading) {
                    if content.isEmpty {
                        Text("Start writing…")
                            .foregroundStyle(.tertiary)
                            .padding(.top, 8)
                            .padding(.leading, 5)
                    }
                    TextEditor(text: $content)
                        .scrollContentBackground(.hidden)
                        .frame(minHeight: 400)
                }
            }
            .padding(.horizontal, 20)
        }
        .background(color.color.ignoresSafeArea()) // the editor reflects the selected color
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if note != nil {
                ToolbarItem(placement: .topBarTrailing) {
                    Button(role: .destructive) {
                        showDeleteConfirmation = true
                    } label: {
                        Image(systemName: "trash")
                    }
                    .tint(.red)
                    .disabled(isBusy)
                    .accessibilityLabel("Delete note")
                }
            }
            ToolbarItem(placement: .topBarTrailing) {
                if isSaving {
                    ProgressView()
                } else {
                    Button("Save", action: save)
                        .fontWeight(.semibold)
                        .tint(Theme.brand)
                        .disabled(isBusy)
                }
            }
        }
        // Deleting requires confirmation (3.4)
        .confirmationDialog(
            "Delete this note?",
            isPresented: $showDeleteConfirmation,
            titleVisibility: .visible
        ) {
            Button("Delete", role: .destructive, action: delete)
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("This can't be undone.")
        }
    }

    private func save() {
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else {
            errorMessage = "Title is required."
            return
        }

        errorMessage = nil
        isSaving = true
        Task {
            defer { isSaving = false }
            do {
                let input = NoteInput(title: trimmedTitle, content: content, color: color, pinned: pinned)
                if let note {
                    _ = try await NotesAPI.updateNote(id: note.id, input)
                } else {
                    _ = try await NotesAPI.createNote(input)
                }
                dismiss() // back to the grid, which reloads
            } catch {
                errorMessage = error.localizedDescription
            }
        }
    }

    private func delete() {
        guard let note else { return }
        isDeleting = true
        Task {
            defer { isDeleting = false }
            do {
                try await NotesAPI.deleteNote(id: note.id)
                dismiss()
            } catch {
                errorMessage = error.localizedDescription
            }
        }
    }
}

/// One color circle. The selected color gets a dark ring and a check mark.
private struct ColorSwatch: View {
    let option: NoteColor
    let isSelected: Bool
    let onSelect: () -> Void

    var body: some View {
        Button(action: onSelect) {
            Circle()
                .fill(option.color)
                .frame(width: 28, height: 28)
                .overlay(
                    Circle().stroke(isSelected ? Color.black : Color.black.opacity(0.15), lineWidth: isSelected ? 2.5 : 1)
                )
                .overlay {
                    if isSelected {
                        Image(systemName: "checkmark")
                            .font(.caption.bold())
                            .foregroundStyle(.black)
                    }
                }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(option.label)
        .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
    }
}
