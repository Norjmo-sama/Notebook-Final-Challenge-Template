//
//  ContentView.swift
//  NotebookiOS
//
//  Shows the login, create-account or home screen depending on whether
//  someone is signed in.
//

import SwiftUI
import FirebaseAuth

struct ContentView: View {
    @State private var isSignedIn = false
    @State private var email: String?
    @State private var showRegister = false

    var body: some View {
        Group {
            if isSignedIn {
                HomeView(email: email, onSignedOut: refreshUser)
            } else if showRegister {
                RegisterView(onBackToLogin: { showRegister = false }, onSignedIn: refreshUser)
            } else {
                LoginView(onCreateAccount: { showRegister = true }, onSignedIn: refreshUser)
            }
        }
        // Firebase restores a saved session when the app reopens
        .onAppear(perform: refreshUser)
    }

    private func refreshUser() {
        let user = Auth.auth().currentUser
        isSignedIn = user != nil
        email = user?.email
        if isSignedIn { showRegister = false }
    }
}
