//
//  NoteCard.swift
//  NotebookiOS
//

import SwiftUI

struct NoteCard: View {
    let note: Note
    var onOpen: () -> Void
    var onTogglePin: () -> Void

    var body: some View {
        ZStack(alignment: .topTrailing) {
            Button(action: onOpen) {
                VStack(alignment: .leading, spacing: 0) {
                    if let photoId = note.photoId {
                        AsyncImage(url: NotesAPI.photoURL(photoId)) { image in
                            image.resizable().scaledToFill()
                        } placeholder: {
                            Color.black.opacity(0.06)
                        }
                        .frame(height: NoteCard.photoHeight)
                        .frame(maxWidth: .infinity)
                        .clipped()
                    }

                VStack(alignment: .leading, spacing: 6) {
                    Text(note.title)
                        .font(.headline)
                        .foregroundStyle(.black)
                        .lineLimit(1)

                    Text(note.content.isEmpty ? "No content" : note.content)
                        .font(.subheadline)
                        .foregroundStyle(.black.opacity(note.content.isEmpty ? 0.45 : 0.7))
                        .italic(note.content.isEmpty)
                        .lineLimit(4)
                        .multilineTextAlignment(.leading)
                }
                .padding(14)
                .padding(.trailing, 22)
                .frame(maxWidth: .infinity, alignment: .topLeading)
                }
            }
            .buttonStyle(.plain)

            Button(action: onTogglePin) {
                Image(note.pinned ? "pin-solid" : "pin-outline")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 10, height: 16)
                    .padding(12)
                    .padding(.top, note.photoId != nil ? NoteCard.photoHeight : 0)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(note.pinned ? "Unpin \(note.title)" : "Pin \(note.title)")
        }
        .background(note.color.color)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    static let photoHeight: CGFloat = 110
}
