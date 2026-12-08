//
//  LoginView.swift
//  NotebookiOS
//

import SwiftUI
import FirebaseAuth

struct LoginView: View {
    var onCreateAccount: () -> Void
    var onSignedIn: () -> Void

    @State private var email = ""
    @State private var password = ""
    @State private var showPassword = false
    @State private var errorMessage: String?
    @State private var isLoading = false

    var body: some View {
        AuthLayout(title: "Pocket Notebook", subtitle: "Log in to see your notes.") {
            FieldCard {
                EmailRow(text: $email)
                FieldDivider()
                PasswordRow(placeholder: "Password", text: $password, isVisible: $showPassword)
            }

            if let errorMessage {
                ErrorText(message: errorMessage)
            }

            PrimaryButton(title: isLoading ? "Logging in…" : "Log in", isLoading: isLoading, action: logIn)
                .padding(.top, 16)

            Button("Create account", action: onCreateAccount)
                .foregroundStyle(Theme.brand)
                .padding(.top, 16)
        }
    }

    private func logIn() {
        let trimmedEmail = email.trimmingCharacters(in: .whitespaces)
        guard !trimmedEmail.isEmpty, !password.isEmpty else {
            errorMessage = "Please enter your email and password."
            return
        }

        errorMessage = nil
        isLoading = true
        Auth.auth().signIn(withEmail: trimmedEmail, password: password) { _, error in
            isLoading = false
            if error != nil {
                errorMessage = "Wrong email or password."
            } else {
                onSignedIn()
            }
        }
    }
}
