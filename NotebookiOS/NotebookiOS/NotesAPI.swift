//
//  NotesAPI.swift
//  NotebookiOS
//

import Foundation
import FirebaseAuth

struct Note: Codable, Identifiable, Hashable {
    let id: String
    let title: String
    let content: String
    let color: NoteColor
    var pinned: Bool
    let photoId: String?
    let createdAt: String
    let updatedAt: String

    enum CodingKeys: String, CodingKey {
        case id = "_id"
        case title, content, color, pinned, photoId, createdAt, updatedAt
    }

    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        id = try values.decode(String.self, forKey: .id)
        title = try values.decode(String.self, forKey: .title)
        content = try values.decodeIfPresent(String.self, forKey: .content) ?? ""
        color = (try? values.decode(NoteColor.self, forKey: .color)) ?? .default
        pinned = try values.decodeIfPresent(Bool.self, forKey: .pinned) ?? false
        photoId = try values.decodeIfPresent(String.self, forKey: .photoId)
        createdAt = try values.decode(String.self, forKey: .createdAt)
        updatedAt = try values.decode(String.self, forKey: .updatedAt)
    }
}

struct NoteInput: Encodable {
    var title: String? = nil
    var content: String? = nil
    var color: NoteColor? = nil
    var pinned: Bool? = nil
}

struct APIError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

enum NotesAPI {
    static let baseURL = URL(string: "http://localhost:3001")!

    static func listNotes() async throws -> [Note] {
        try decode([Note].self, from: try await send("/notes"))
    }

    static func createNote(_ input: NoteInput) async throws -> Note {
        try decode(Note.self, from: try await send("/notes", method: "POST", body: input))
    }

    static func updateNote(id: String, _ input: NoteInput) async throws -> Note {
        try decode(Note.self, from: try await send("/notes/\(id)", method: "PATCH", body: input))
    }

    static func setPinned(id: String, _ pinned: Bool) async throws -> Note {
        try await updateNote(id: id, NoteInput(pinned: pinned))
    }

    static func deleteNote(id: String) async throws {
        _ = try await send("/notes/\(id)", method: "DELETE")
    }

    static let maxPhotoBytes = 6 * 1024 * 1024

    static func photoURL(_ photoId: String) -> URL {
        baseURL.appending(path: "/photos/\(photoId)")
    }

    static func uploadPhoto(noteId: String, jpeg: Data) async throws -> Note {
        let boundary = "PocketNotebook\(UUID().uuidString)"
        var body = Data()
        body.append(Data("--\(boundary)\r\n".utf8))
        body.append(Data("Content-Disposition: form-data; name=\"photo\"; filename=\"photo.jpg\"\r\n".utf8))
        body.append(Data("Content-Type: image/jpeg\r\n\r\n".utf8))
        body.append(jpeg)
        body.append(Data("\r\n--\(boundary)--\r\n".utf8))

        let data = try await send(
            "/notes/\(noteId)/photo",
            method: "POST",
            rawBody: body,
            contentType: "multipart/form-data; boundary=\(boundary)"
        )
        return try decode(Note.self, from: data)
    }

    static func removePhoto(noteId: String) async throws -> Note {
        try decode(Note.self, from: try await send("/notes/\(noteId)/photo", method: "DELETE"))
    }

    private static func idToken() async throws -> String {
        guard let user = Auth.auth().currentUser else {
            throw APIError(message: "You're not logged in.")
        }
        return try await withCheckedThrowingContinuation { continuation in
            user.getIDToken { token, error in
                if let token {
                    continuation.resume(returning: token)
                } else {
                    continuation.resume(throwing: error ?? APIError(message: "Couldn't get token."))
                }
            }
        }
    }

    private static func send(
        _ path: String,
        method: String = "GET",
        body: NoteInput? = nil,
        rawBody: Data? = nil,
        contentType: String? = nil
    ) async throws -> Data {
        var request = URLRequest(url: baseURL.appending(path: path))
        request.httpMethod = method
        request.timeoutInterval = 20
        request.setValue("Bearer \(try await idToken())", forHTTPHeaderField: "Authorization")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(body)
        } else if let rawBody {
            request.setValue(contentType, forHTTPHeaderField: "Content-Type")
            request.httpBody = rawBody
        }

        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            throw APIError(message: errorMessage(from: data) ?? "Request failed (\(status)).")
        }
        return data
    }

    private static func decode<T: Decodable>(_ type: T.Type, from data: Data) throws -> T {
        try JSONDecoder().decode(type, from: data)
    }

    private static func errorMessage(from data: Data) -> String? {
        guard let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        if let message = json["message"] as? String { return message }
        if let messages = json["message"] as? [String] { return messages.joined(separator: ", ") }
        return nil
    }
}
