//
//  NoteCard.swift
//  NotebookiOS
//
//  Reusable card for one note: its color, title, a short preview, and a pin button.
//  Used for both pinned and regular notes.
//

import SwiftUI

struct NoteCard: View {
    let note: Note
    var onOpen: () -> Void
    var onTogglePin: () -> Void

    var body: some View {
        ZStack(alignment: .topTrailing) {
            // The whole card opens the note
            Button(action: onOpen) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(note.title)
                        .font(.headline)
                        .foregroundStyle(.black)
                        .lineLimit(1)

                    Text(note.content.isEmpty ? "No content" : note.content)
                        .font(.subheadline)
                        .foregroundStyle(.black.opacity(note.content.isEmpty ? 0.45 : 0.7))
                        .italic(note.content.isEmpty)
                        .lineLimit(4) // limit the preview, then "…"
                        .multilineTextAlignment(.leading)
                }
                .padding(14)
                .padding(.trailing, 22) // room for the pin
                .frame(maxWidth: .infinity, alignment: .topLeading)
            }
            .buttonStyle(.plain)

            // Pin button: solid pin when pinned, outline when not
            Button(action: onTogglePin) {
                Image(note.pinned ? "pin-solid" : "pin-outline")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 10, height: 16)
                    .padding(12) // bigger tap area
            }
            .buttonStyle(.plain)
            .accessibilityLabel(note.pinned ? "Unpin \(note.title)" : "Pin \(note.title)")
        }
        .background(note.color.color)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}
