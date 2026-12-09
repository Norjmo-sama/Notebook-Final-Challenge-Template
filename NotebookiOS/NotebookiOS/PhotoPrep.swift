//
//  PhotoPrep.swift
//  NotebookiOS
//

import UIKit

enum PhotoPrep {
    static func jpeg(from data: Data, maxSize: CGFloat = 1600, quality: CGFloat = 0.85) -> Data? {
        guard let image = UIImage(data: data) else { return nil }

        let scale = min(1, maxSize / max(image.size.width, image.size.height))
        let size = CGSize(width: (image.size.width * scale).rounded(), height: (image.size.height * scale).rounded())

        let format = UIGraphicsImageRendererFormat.default()
        format.scale = 1 // size is in pixels
        let resized = UIGraphicsImageRenderer(size: size, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }
        return resized.jpegData(compressionQuality: quality)
    }
}
