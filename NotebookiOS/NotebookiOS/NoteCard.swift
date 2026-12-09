//
//  NoteCard.swift
//  NotebookiOS
//
//  Reusable card for one note: title plus a short preview of the content.
//

import SwiftUI

struct NoteCard: View {
    let note: Note

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(note.title)
                .font(.headline)
                .foregroundStyle(.primary)
                .lineLimit(1)

            Text(note.content.isEmpty ? "No content" : note.content)
                .font(.subheadline)
                .foregroundStyle(note.content.isEmpty ? .tertiary : .secondary)
                .italic(note.content.isEmpty)
                .lineLimit(4) // limit the preview, then "…"
                .multilineTextAlignment(.leading)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .topLeading)
        .background(Color(.secondarySystemGroupedBackground))
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}
