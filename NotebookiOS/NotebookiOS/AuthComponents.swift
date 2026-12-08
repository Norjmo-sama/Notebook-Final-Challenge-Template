//
//  AuthComponents.swift
//  NotebookiOS
//
//  Shared pieces for the login and create-account screens.
//

import SwiftUI

enum Theme {
    /// Brand color for buttons and links (from Assets.xcassets)
    static let brand = Color("purple2")
}

/// Icon, title and subtitle centered on the screen, with the form underneath.
struct AuthLayout<Content: View>: View {
    let title: String
    let subtitle: String
    @ViewBuilder var content: Content

    var body: some View {
        GeometryReader { geometry in
            ScrollView {
                VStack(spacing: 0) {
                    Image("pocket-notebook-app-icon")
                        .resizable()
                        .scaledToFit()
                        .frame(width: 64, height: 64)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        .padding(.bottom, 16)

                    Text(title)
                        .font(.title.bold())

                    Text(subtitle)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .padding(.top, 6)

                    content
                        .padding(.top, 24)
                }
                .padding(.horizontal, 20)
                .frame(maxWidth: .infinity, minHeight: geometry.size.height)
            }
        }
        .background(Color(.systemGroupedBackground))
    }
}

/// The white rounded card that groups the text fields.
struct FieldCard<Content: View>: View {
    @ViewBuilder var content: Content

    var body: some View {
        VStack(spacing: 0) {
            content
        }
        .background(Color(.secondarySystemGroupedBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
    }
}

struct FieldDivider: View {
    var body: some View {
        Divider().padding(.leading, 16)
    }
}

struct EmailRow: View {
    @Binding var text: String

    var body: some View {
        TextField("Email address", text: $text)
            .keyboardType(.emailAddress)
            .textContentType(.username)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
            .padding(.horizontal, 16)
            .frame(height: 48)
    }
}

/// A password field that can show or hide its text. The eye button is optional.
struct PasswordRow: View {
    let placeholder: String
    @Binding var text: String
    @Binding var isVisible: Bool
    var showsToggle = true
    var contentType: UITextContentType = .password

    var body: some View {
        HStack {
            Group {
                if isVisible {
                    TextField(placeholder, text: $text)
                } else {
                    SecureField(placeholder, text: $text)
                }
            }
            .textContentType(contentType)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()

            if showsToggle {
                Button {
                    isVisible.toggle()
                } label: {
                    Image(systemName: isVisible ? "eye.slash" : "eye")
                        .foregroundStyle(.secondary)
                }
                .accessibilityLabel(isVisible ? "Hide password" : "Show password")
            }
        }
        .padding(.horizontal, 16)
        .frame(height: 48)
    }
}

struct ErrorText: View {
    let message: String

    var body: some View {
        Text(message)
            .font(.footnote)
            .foregroundStyle(.red)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.top, 8)
            .padding(.leading, 4)
    }
}

/// Full-width brand button with a spinner while loading.
struct PrimaryButton: View {
    let title: String
    let isLoading: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                if isLoading {
                    ProgressView().tint(.white)
                }
                Text(title).fontWeight(.semibold)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 48)
            .foregroundStyle(.white)
            .background(
                Theme.brand.opacity(isLoading ? 0.6 : 1),
                in: RoundedRectangle(cornerRadius: 12, style: .continuous)
            )
        }
        .disabled(isLoading)
    }
}
