//
//  HomeView.swift
//  NotebookiOS
//

import SwiftUI
import FirebaseAuth

// The iOS Simulator shares the Mac's network, so localhost reaches NestJS directly.
private let apiURL = URL(string: "http://localhost:3001/authed")!

struct HomeView: View {
    let email: String?
    var onSignedOut: () -> Void

    @State private var result: String?
    @State private var isChecking = false

    var body: some View {
        VStack(spacing: 0) {
            Spacer()

            Text("You're logged in.")
                .font(.title3)
            if let email {
                Text(email)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .padding(.top, 4)
            }

            Spacer()

            if let result {
                Text(result)
                    .font(.footnote.weight(.semibold))
                    .multilineTextAlignment(.center)
                    .padding(.bottom, 12)
            }

            HStack(spacing: 12) {
                Button(action: checkAPI) {
                    Text(isChecking ? "Checking…" : "Check API")
                        .frame(maxWidth: .infinity)
                }
                .disabled(isChecking)

                Button(action: logOut) {
                    Text("Log out")
                        .frame(maxWidth: .infinity)
                }
            }
            .buttonStyle(.bordered)
            .controlSize(.large)
            .tint(Theme.brand)
        }
        .padding(20)
    }

    /// 1. Get the Firebase ID token, 2. send it to the protected API endpoint.
    private func checkAPI() {
        guard let user = Auth.auth().currentUser else { return }
        isChecking = true
        result = nil

        user.getIDToken { token, error in
            guard let token, error == nil else {
                result = "Couldn't get token"
                isChecking = false
                return
            }
            Task {
                result = await callAuthed(token: token)
                isChecking = false
            }
        }
    }

    private func logOut() {
        do {
            try Auth.auth().signOut()
            onSignedOut()
        } catch {
            result = "Couldn't log out"
        }
    }
}

/// Sends GET /authed with "Authorization: Bearer <token>" and returns "<status>: <body>".
func callAuthed(token: String) async -> String {
    var request = URLRequest(url: apiURL)
    request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    request.timeoutInterval = 5

    do {
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        return "\(status): \(String(decoding: data, as: UTF8.self))"
    } catch {
        return "Error: \(error.localizedDescription)"
    }
}
