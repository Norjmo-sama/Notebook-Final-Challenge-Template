//
//  RegisterView.swift
//  NotebookiOS
//

import SwiftUI
import FirebaseAuth

struct RegisterView: View {
    var onBackToLogin: () -> Void
    var onSignedIn: () -> Void

    @State private var email = ""
    @State private var password = ""
    @State private var confirmPassword = ""
    @State private var showPassword = false
    @State private var errorMessage: String?
    @State private var isLoading = false

    var body: some View {
        AuthLayout(title: "Create account", subtitle: "Create an account to save your notes.") {
            FieldCard {
                EmailRow(text: $email)
                FieldDivider()
                PasswordRow(
                    placeholder: "Password",
                    text: $password,
                    isVisible: $showPassword,
                    contentType: .newPassword
                )
                FieldDivider()
                PasswordRow(
                    placeholder: "Confirm password",
                    text: $confirmPassword,
                    isVisible: $showPassword,
                    showsToggle: false,
                    contentType: .newPassword
                )
            }

            if let errorMessage {
                ErrorText(message: errorMessage)
            }

            PrimaryButton(
                title: isLoading ? "Creating account…" : "Create account",
                isLoading: isLoading,
                action: createAccount
            )
            .padding(.top, 16)

            Button("Back to log in", action: onBackToLogin)
                .foregroundStyle(Theme.brand)
                .padding(.top, 16)
        }
    }

    private func createAccount() {
        // Validate before calling Firebase
        let trimmedEmail = email.trimmingCharacters(in: .whitespaces)
        if trimmedEmail.isEmpty {
            errorMessage = "Please enter your email address."
            return
        }
        if password.count < 6 {
            errorMessage = "Password must be at least 6 characters."
            return
        }
        if password != confirmPassword {
            errorMessage = "Passwords don't match."
            return
        }

        errorMessage = nil
        isLoading = true
        // Creates the account AND signs the user in
        Auth.auth().createUser(withEmail: trimmedEmail, password: password) { _, error in
            isLoading = false
            guard let error else {
                onSignedIn()
                return
            }
            // Firebase Auth error codes
            switch (error as NSError).code {
            case 17007: errorMessage = "An account with this email already exists."   // emailAlreadyInUse
            case 17008: errorMessage = "Please enter a valid email address."           // invalidEmail
            case 17026: errorMessage = "Password must be at least 6 characters."       // weakPassword
            default: errorMessage = "Couldn't create account. Please try again."
            }
        }
    }
}
