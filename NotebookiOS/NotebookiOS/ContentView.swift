//
//  ContentView.swift
//  NotebookiOS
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
                NotesView(onSignedOut: refreshUser)
            } else if showRegister {
                RegisterView(onBackToLogin: { showRegister = false }, onSignedIn: refreshUser)
            } else {
                LoginView(onCreateAccount: { showRegister = true }, onSignedIn: refreshUser)
            }
        }
        .onAppear(perform: refreshUser)
    }

    private func refreshUser() {
        let user = Auth.auth().currentUser
        isSignedIn = user != nil
        email = user?.email
        if isSignedIn { showRegister = false }
    }
}
