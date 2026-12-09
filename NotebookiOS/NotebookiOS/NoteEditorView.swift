//
//  NoteEditorView.swift
//  NotebookiOS
//

import SwiftUI
import PhotosUI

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

    @State private var savedNote: Note?

    @State private var pickerItem: PhotosPickerItem?
    @State private var newPhoto: Data?
    @State private var newPhotoPreview: UIImage?
    @State private var removeCurrentPhoto = false
    @State private var isPreparingPhoto = false

    init(note: Note?) {
        self.note = note
        _title = State(initialValue: note?.title ?? "")
        _content = State(initialValue: note?.content ?? "")
        _color = State(initialValue: note?.color ?? .default)
        _pinned = State(initialValue: note?.pinned ?? false)
        _savedNote = State(initialValue: note)
    }

    private var isBusy: Bool { isSaving || isDeleting || isPreparingPhoto }

    private var currentPhotoId: String? {
        removeCurrentPhoto ? nil : savedNote?.photoId
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                photoSection

                TextField("Title", text: $title, axis: .vertical)
                    .font(.largeTitle.bold())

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
        .background(color.color.ignoresSafeArea())
        .navigationBarTitleDisplayMode(.inline)

        .onChange(of: pickerItem) { _, item in
            guard let item else { return }
            Task { await loadPickedPhoto(item) }
        }
        .toolbar {
            if savedNote != nil {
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

    @ViewBuilder
    private var photoSection: some View {
        if newPhotoPreview != nil || currentPhotoId != nil {
            ZStack(alignment: .bottomTrailing) {
                Group {
                    if let newPhotoPreview {
                        Image(uiImage: newPhotoPreview).resizable().scaledToFill()
                    } else if let currentPhotoId {
                        AsyncImage(url: NotesAPI.photoURL(currentPhotoId)) { image in
                            image.resizable().scaledToFill()
                        } placeholder: {
                            Color.black.opacity(0.06)
                        }
                    }
                }
                .frame(height: 200)
                .frame(maxWidth: .infinity)
                .clipped()
                .accessibilityLabel("Note photo")

                HStack(spacing: 8) {
                    PhotosPicker(selection: $pickerItem, matching: .images) {
                        Text("Change photo")
                    }
                    .buttonStyle(PhotoActionStyle(textColor: .black))

                    Button("Remove") {
                        newPhoto = nil
                        newPhotoPreview = nil
                        removeCurrentPhoto = true
                    }
                    .buttonStyle(PhotoActionStyle(textColor: .red))
                }
                .disabled(isBusy)
                .padding(10)
            }
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .padding(.top, 8)
        } else {
            PhotosPicker(selection: $pickerItem, matching: .images) {
                Label(isPreparingPhoto ? "Preparing photo…" : "Add photo", systemImage: "photo")
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .overlay(
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .strokeBorder(Color.black.opacity(0.2), style: StrokeStyle(lineWidth: 1.5, dash: [6]))
                    )
            }
            .tint(.black)
            .disabled(isBusy)
            .padding(.top, 8)
        }
    }

    private func loadPickedPhoto(_ item: PhotosPickerItem) async {
        isPreparingPhoto = true
        errorMessage = nil
        defer {
            isPreparingPhoto = false
            pickerItem = nil
        }
        do {
            guard let data = try await item.loadTransferable(type: Data.self),
                  let jpeg = PhotoPrep.jpeg(from: data) else {
                errorMessage = "Couldn't read that image."
                return
            }
            guard jpeg.count <= NotesAPI.maxPhotoBytes else {
                errorMessage = "That photo is too large (max 6 MB)."
                return
            }
            newPhoto = jpeg
            newPhotoPreview = UIImage(data: jpeg)
            removeCurrentPhoto = false
        } catch {
            errorMessage = "Couldn't read that image."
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

            let saved: Note
            do {
                let input = NoteInput(title: trimmedTitle, content: content, color: color, pinned: pinned)
                if let existing = savedNote {
                    saved = try await NotesAPI.updateNote(id: existing.id, input)
                } else {
                    saved = try await NotesAPI.createNote(input)
                }
                savedNote = saved
            } catch {
                errorMessage = error.localizedDescription
                return
            }

            do {
                if let newPhoto {
                    _ = try await NotesAPI.uploadPhoto(noteId: saved.id, jpeg: newPhoto)
                } else if removeCurrentPhoto, saved.photoId != nil {
                    _ = try await NotesAPI.removePhoto(noteId: saved.id)
                }
                dismiss()
            } catch {
                errorMessage = "Note saved, but the photo couldn't be updated: \(error.localizedDescription)"
            }
        }
    }

    private func delete() {
        guard let note = savedNote else { return }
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

private struct PhotoActionStyle: ButtonStyle {
    let textColor: Color

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.footnote.weight(.semibold))
            .foregroundStyle(textColor)
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .background(.white, in: RoundedRectangle(cornerRadius: 8, style: .continuous))
            .opacity(configuration.isPressed ? 0.7 : 1)
    }
}
