//
//  NoteColors.swift
//  NotebookiOS
//
//  The five note colors (4.2). The raw values match the API, the web app and Android.
//  The colors themselves live in Assets.xcassets (yellow1, blue1, green1, pink1, gray1).
//

import SwiftUI

enum NoteColor: String, CaseIterable, Codable, Identifiable {
    case yellow, blue, green, pink, gray

    static let `default`: NoteColor = .yellow

    var id: String { rawValue }

    /// The color from Assets.xcassets, e.g. "yellow1"
    var color: Color { Color("\(rawValue)1") }

    var label: String { rawValue.capitalized }
}
