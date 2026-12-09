//
//  NotesAPI.swift
//  NotebookiOS
//
//  Talks to the NestJS /notes endpoints, sending the Firebase ID token with every request.
//

import Foundation
import FirebaseAuth

/// A note as the API returns it.
struct Note: Codable, Identifiable, Hashable {
    let id: String
    let title: String
    let content: String
    let color: NoteColor
    var pinned: Bool
    let createdAt: String
    let updatedAt: String

    // MongoDB calls the id "_id"
    enum CodingKeys: String, CodingKey {
        case id = "_id"
        case title, content, color, pinned, createdAt, updatedAt
    }

    /// Falls back to the default color / not pinned if a field is missing or unknown.
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        id = try values.decode(String.self, forKey: .id)
        title = try values.decode(String.self, forKey: .title)
        content = try values.decodeIfPresent(String.self, forKey: .content) ?? ""
        color = (try? values.decode(NoteColor.self, forKey: .color)) ?? .default
        pinned = try values.decodeIfPresent(Bool.self, forKey: .pinned) ?? false
        createdAt = try values.decode(String.self, forKey: .createdAt)
        updatedAt = try values.decode(String.self, forKey: .updatedAt)
    }
}

/// What we send when creating or updating a note. (No owner: the API takes it from the token.)
/// Fields left as nil aren't sent, so NoteInput(pinned: true) only changes pinned.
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
    // The iOS Simulator shares the Mac's network, so localhost reaches NestJS directly.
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

    /// Pin or unpin: sends only { "pinned": ... }, so everything else is kept.
    static func setPinned(id: String, _ pinned: Bool) async throws -> Note {
        try await updateNote(id: id, NoteInput(pinned: pinned))
    }

    static func deleteNote(id: String) async throws {
        _ = try await send("/notes/\(id)", method: "DELETE") // 204 No Content
    }

    // MARK: - Helpers

    /// Gets a fresh Firebase ID token for the logged-in user.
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

    /// Sends a request with "Authorization: Bearer <token>" and returns the body.
    /// Throws an APIError with the server's message if the status isn't 2xx.
    private static func send(_ path: String, method: String = "GET", body: NoteInput? = nil) async throws -> Data {
        var request = URLRequest(url: baseURL.appending(path: path))
        request.httpMethod = method
        request.timeoutInterval = 10
        request.setValue("Bearer \(try await idToken())", forHTTPHeaderField: "Authorization")
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONEncoder().encode(body)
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

    /// NestJS errors look like { "message": "..." } or { "message": ["...", "..."] }
    private static func errorMessage(from data: Data) -> String? {
        guard let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        if let message = json["message"] as? String { return message }
        if let messages = json["message"] as? [String] { return messages.joined(separator: ", ") }
        return nil
    }
}
