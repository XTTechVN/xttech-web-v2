import Capacitor
import Foundation
import Photos
import UIKit

/**
 * Lưu tệp đã tải (từ tin nhắn chat) vào máy (cùng tên hàm với plugin Android `NativeFile`).
 *
 * iOS không có thư mục Tải xuống chung: ảnh/video lưu vào Thư viện ảnh (chỉ cần quyền thêm ảnh), tệp khác mở hộp
 * "Lưu vào Tệp" để người dùng chọn thư mục. Nguồn là tệp tạm trong thư mục Caches của app do JS ghi (tên tệp = tên hiển thị).
 */
@objc(NativeFilePlugin)
public class NativeFilePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeFilePlugin"
    public let jsName = "NativeFile"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "saveToDevice", returnType: CAPPluginReturnPromise)
    ]

    /// Giữ delegate hộp thoại (UIDocumentPickerViewController.delegate chỉ là weak)
    private var pickerDelegate: ExportDelegate?

    private static let photoExtensions: Set<String> = ["jpg", "jpeg", "png", "gif", "heic", "heif"]
    private static let videoExtensions: Set<String> = ["mov", "mp4", "m4v"]

    /// Tệp nguồn phải nằm trong thư mục Caches của app
    private func resolveCacheFile(_ raw: String) -> URL? {
        let url = raw.hasPrefix("file://") ? URL(string: raw) : URL(fileURLWithPath: raw)
        guard let file = url?.standardizedFileURL, FileManager.default.fileExists(atPath: file.path),
              let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?.standardizedFileURL
        else { return nil }
        return file.path.hasPrefix(caches.path + "/") ? file : nil
    }

    @objc func saveToDevice(_ call: CAPPluginCall) {
        guard let file = resolveCacheFile(call.getString("path", "")) else {
            call.reject("Không tìm thấy tệp cần lưu")
            return
        }
        let ext = file.pathExtension.lowercased()
        if NativeFilePlugin.photoExtensions.contains(ext) {
            saveToPhotos(call, file: file, type: .photo)
        } else if NativeFilePlugin.videoExtensions.contains(ext) {
            saveToPhotos(call, file: file, type: .video)
        } else {
            presentExport(call, file: file)
        }
    }

    private func saveToPhotos(_ call: CAPPluginCall, file: URL, type: PHAssetResourceType) {
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                // Không cho thêm vào Thư viện ảnh: chuyển sang hộp "Lưu vào Tệp"
                self.presentExport(call, file: file)
                return
            }
            PHPhotoLibrary.shared().performChanges({
                let options = PHAssetResourceCreationOptions()
                options.originalFilename = file.lastPathComponent
                PHAssetCreationRequest.forAsset().addResource(with: type, fileURL: file, options: options)
            }, completionHandler: { success, _ in
                if success {
                    call.resolve(["location": "photos"])
                } else {
                    self.presentExport(call, file: file)
                }
            })
        }
    }

    private func presentExport(_ call: CAPPluginCall, file: URL) {
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else {
                call.reject("Không mở được hộp lưu tệp")
                return
            }
            let delegate = ExportDelegate { [weak self] location in
                self?.pickerDelegate = nil
                call.resolve(["location": location])
            }
            self.pickerDelegate = delegate
            let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
            picker.delegate = delegate
            controller.present(picker, animated: true)
        }
    }

    private final class ExportDelegate: NSObject, UIDocumentPickerDelegate {
        private let finish: (String) -> Void

        init(finish: @escaping (String) -> Void) {
            self.finish = finish
        }

        func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
            finish("files")
        }

        func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
            finish("cancelled")
        }
    }
}
