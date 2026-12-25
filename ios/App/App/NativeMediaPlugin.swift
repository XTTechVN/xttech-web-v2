import AVFoundation
import Capacitor
import Foundation
import Photos
import PhotosUI
import UIKit

/**
 * Thư viện ảnh/video của máy cho bảng chọn tự dựng trong chat (cùng tên hàm với plugin Android `NativeMedia`).
 *
 * Không tải tệp qua URL (WebView của app chạy từ máy chủ từ xa): thumbnail trả dạng data URL nhỏ, còn tệp gốc được xuất ra
 * thư mục tạm rồi đọc từng khúc base64 (prepareAsset -> readChunk -> releaseAsset) để video lớn không nằm trọn trong một lần gọi.
 * Có `maxSide` thì ảnh được thu nhỏ và nén JPEG ngay ở đây (khỏi chuyển cả ảnh gốc qua cầu nối); GIF và ảnh trong suốt giữ nguyên.
 * Ảnh HEIC/HEIF đổi sang JPEG; video xuất MP4 (H.264) để mọi thiết bị xem được.
 */
@objc(NativeMediaPlugin)
public class NativeMediaPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NativeMediaPlugin"
    public let jsName = "NativeMedia"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openLimitedPicker", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAlbums", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getAssets", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepareAsset", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readChunk", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "releaseAsset", returnType: CAPPluginReturnPromise)
    ]

    private static let albumAll = "all"
    private static let albumVideos = "videos"
    private static let thumbSize = CGSize(width: 240, height: 240)
    private static let maxPage = 120
    private static let maxChunk = 2 * 1024 * 1024

    /// Thu nhỏ tối đa 2 ảnh cùng lúc: chọn nhanh nhiều ảnh lớn dễ hết bộ nhớ, mà một ảnh iCloud tải chậm cũng không chặn hết
    private static let resizeQueue: OperationQueue = {
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 2
        queue.qualityOfService = .userInitiated
        return queue
    }()

    private static let exportDir: URL = {
        FileManager.default.temporaryDirectory.appendingPathComponent("xt-media", isDirectory: true)
    }()

    public override func load() {
        super.load()
        // Dọn tệp xuất còn sót của lần chạy trước
        try? FileManager.default.removeItem(at: NativeMediaPlugin.exportDir)
    }

    // MARK: - Quyền

    private static func statusText(_ status: PHAuthorizationStatus) -> String {
        switch status {
        case .authorized: return "granted"
        case .limited: return "limited"
        case .notDetermined: return "prompt"
        default: return "denied"
        }
    }

    private func isUsable(_ status: PHAuthorizationStatus) -> Bool {
        status == .authorized || status == .limited
    }

    @objc func getPermission(_ call: CAPPluginCall) {
        call.resolve(["status": NativeMediaPlugin.statusText(PHPhotoLibrary.authorizationStatus(for: .readWrite))])
    }

    @objc func requestPermission(_ call: CAPPluginCall) {
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
            call.resolve(["status": NativeMediaPlugin.statusText(status)])
        }
    }

    /// Quyền "một số ảnh": mở hộp thoại hệ thống để chọn thêm ảnh cho app
    @objc func openLimitedPicker(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else {
                call.resolve(["status": NativeMediaPlugin.statusText(PHPhotoLibrary.authorizationStatus(for: .readWrite))])
                return
            }
            PHPhotoLibrary.shared().presentLimitedLibraryPicker(from: controller) { _ in
                call.resolve(["status": NativeMediaPlugin.statusText(PHPhotoLibrary.authorizationStatus(for: .readWrite))])
            }
        }
    }

    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let url = URL(string: UIApplication.openSettingsURLString) else {
                call.reject("Không mở được cài đặt")
                return
            }
            UIApplication.shared.open(url) { ok in
                if ok { call.resolve() } else { call.reject("Không mở được cài đặt") }
            }
        }
    }

    // MARK: - Album

    private static func mediaOptions(videosOnly: Bool = false) -> PHFetchOptions {
        let options = PHFetchOptions()
        options.predicate = videosOnly
            ? NSPredicate(format: "mediaType == %d", PHAssetMediaType.video.rawValue)
            : NSPredicate(format: "mediaType == %d OR mediaType == %d", PHAssetMediaType.image.rawValue, PHAssetMediaType.video.rawValue)
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        return options
    }

    @objc func getAlbums(_ call: CAPPluginCall) {
        guard isUsable(PHPhotoLibrary.authorizationStatus(for: .readWrite)) else {
            call.reject("Chưa được cấp quyền truy cập ảnh")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let total = PHAsset.fetchAssets(with: NativeMediaPlugin.mediaOptions()).count
            let videos = PHAsset.fetchAssets(with: NativeMediaPlugin.mediaOptions(videosOnly: true)).count

            var albums: [[String: Any]] = []
            let countOptions = NativeMediaPlugin.mediaOptions()
            let append: (PHAssetCollection) -> Void = { collection in
                let count = PHAsset.fetchAssets(in: collection, options: countOptions).count
                guard count > 0, let title = collection.localizedTitle else { return }
                albums.append(["id": collection.localIdentifier, "name": title, "count": count])
            }
            let smartSubtypes: [PHAssetCollectionSubtype] = [.smartAlbumFavorites, .smartAlbumScreenshots, .smartAlbumSelfPortraits, .smartAlbumPanoramas, .smartAlbumLivePhotos]
            for subtype in smartSubtypes {
                PHAssetCollection.fetchAssetCollections(with: .smartAlbum, subtype: subtype, options: nil).enumerateObjects { collection, _, _ in append(collection) }
            }
            PHAssetCollection.fetchAssetCollections(with: .album, subtype: .albumRegular, options: nil).enumerateObjects { collection, _, _ in append(collection) }
            albums.sort { ($0["count"] as? Int ?? 0) > ($1["count"] as? Int ?? 0) }

            call.resolve(["total": total, "videos": videos, "albums": albums])
        }
    }

    // MARK: - Danh sách + thumbnail

    @objc func getAssets(_ call: CAPPluginCall) {
        guard isUsable(PHPhotoLibrary.authorizationStatus(for: .readWrite)) else {
            call.reject("Chưa được cấp quyền truy cập ảnh")
            return
        }
        let albumId = call.getString("albumId", NativeMediaPlugin.albumAll)
        let offset = max(0, call.getInt("offset", 0))
        let limit = min(NativeMediaPlugin.maxPage, max(1, call.getInt("limit", 60)))

        DispatchQueue.global(qos: .userInitiated).async {
            let result: PHFetchResult<PHAsset>
            if albumId == NativeMediaPlugin.albumAll {
                result = PHAsset.fetchAssets(with: NativeMediaPlugin.mediaOptions())
            } else if albumId == NativeMediaPlugin.albumVideos {
                result = PHAsset.fetchAssets(with: NativeMediaPlugin.mediaOptions(videosOnly: true))
            } else if let collection = PHAssetCollection.fetchAssetCollections(withLocalIdentifiers: [albumId], options: nil).firstObject {
                result = PHAsset.fetchAssets(in: collection, options: NativeMediaPlugin.mediaOptions())
            } else {
                call.reject("Không tìm thấy album")
                return
            }

            let end = min(offset + limit, result.count)
            guard offset < end else {
                call.resolve(["items": [[String: Any]](), "hasMore": false])
                return
            }
            let assets = result.objects(at: IndexSet(integersIn: offset..<end))
            var items = [[String: Any]?](repeating: nil, count: assets.count)
            let lock = NSLock()
            let manager = PHImageManager.default()
            let options = PHImageRequestOptions()
            options.isSynchronous = true
            options.deliveryMode = .fastFormat
            options.resizeMode = .fast
            options.isNetworkAccessAllowed = false

            DispatchQueue.concurrentPerform(iterations: assets.count) { index in
                let asset = assets[index]
                var thumb = ""
                manager.requestImage(for: asset, targetSize: NativeMediaPlugin.thumbSize, contentMode: .aspectFill, options: options) { image, _ in
                    if let data = image?.jpegData(compressionQuality: 0.7) {
                        thumb = "data:image/jpeg;base64," + data.base64EncodedString()
                    }
                }
                let item: [String: Any] = [
                    "id": asset.localIdentifier,
                    "kind": asset.mediaType == .video ? "video" : "image",
                    "durationMs": Int(asset.duration * 1000),
                    "width": asset.pixelWidth,
                    "height": asset.pixelHeight,
                    "thumb": thumb
                ]
                lock.lock()
                items[index] = item
                lock.unlock()
            }

            call.resolve(["items": items.compactMap { $0 }, "hasMore": end < result.count])
        }
    }

    // MARK: - Tệp gốc

    private static func mimeType(forExtension ext: String) -> String {
        switch ext.lowercased() {
        case "jpg", "jpeg": return "image/jpeg"
        case "png": return "image/png"
        case "gif": return "image/gif"
        case "webp": return "image/webp"
        case "mp4": return "video/mp4"
        case "mov": return "video/quicktime"
        case "m4v": return "video/x-m4v"
        default: return "application/octet-stream"
        }
    }

    private func isInsideExportDir(_ path: String) -> Bool {
        URL(fileURLWithPath: path).standardizedFileURL.path.hasPrefix(NativeMediaPlugin.exportDir.standardizedFileURL.path + "/")
    }

    private func finishPrepare(_ call: CAPPluginCall, url: URL, name: String, resized: Bool = false) {
        let attributes = try? FileManager.default.attributesOfItem(atPath: url.path)
        let size = (attributes?[.size] as? NSNumber)?.intValue ?? 0
        call.resolve([
            "handle": url.path,
            "name": name,
            "mimeType": NativeMediaPlugin.mimeType(forExtension: url.pathExtension),
            "size": size,
            "resized": resized
        ])
    }

    @objc func prepareAsset(_ call: CAPPluginCall) {
        let id = call.getString("id", "")
        guard let asset = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject else {
            call.reject("Không tìm thấy tệp")
            return
        }
        do {
            try FileManager.default.createDirectory(at: NativeMediaPlugin.exportDir, withIntermediateDirectories: true)
        } catch {
            call.reject("Không tạo được thư mục tạm")
            return
        }
        let original = PHAssetResource.assetResources(for: asset).first?.originalFilename ?? "media"
        let baseName = (original as NSString).deletingPathExtension

        if asset.mediaType == .video {
            exportVideo(asset, call: call, baseName: baseName)
        } else {
            let maxSide = call.getInt("maxSide", 0)
            // GIF có thể động, PNG/WebP có thể trong suốt, JPEG đã đủ nhỏ thì khỏi nén lại: để nguyên, web tự xử lý
            let ext = (original as NSString).pathExtension.lowercased()
            let smallJpeg = ["jpg", "jpeg"].contains(ext) && max(asset.pixelWidth, asset.pixelHeight) <= maxSide
            if maxSide > 0 && !smallJpeg && !["gif", "png", "webp"].contains(ext) {
                exportResizedImage(asset, maxSide: maxSide, call: call, original: original, baseName: baseName)
            } else {
                exportImage(asset, call: call, original: original, baseName: baseName)
            }
        }
    }

    /// Thu nhỏ bằng PhotoKit (đã áp hướng xoay và chỉnh sửa của người dùng), xuất JPEG. Lỗi thì lùi về ảnh gốc
    private func exportResizedImage(_ asset: PHAsset, maxSide: Int, call: CAPPluginCall, original: String, baseName: String) {
        let longest = max(asset.pixelWidth, asset.pixelHeight)
        let scale = longest > maxSide ? CGFloat(maxSide) / CGFloat(longest) : 1
        let target = CGSize(width: CGFloat(asset.pixelWidth) * scale, height: CGFloat(asset.pixelHeight) * scale)
        let options = PHImageRequestOptions()
        options.isNetworkAccessAllowed = true
        options.version = .current
        options.deliveryMode = .highQualityFormat
        options.resizeMode = .exact
        options.isSynchronous = true
        NativeMediaPlugin.resizeQueue.addOperation {
            autoreleasepool {
                var jpeg: Data?
                PHImageManager.default().requestImage(for: asset, targetSize: target, contentMode: .aspectFit, options: options) { image, _ in
                    jpeg = image?.jpegData(compressionQuality: 0.82)
                }
                let url = NativeMediaPlugin.exportDir.appendingPathComponent(UUID().uuidString).appendingPathExtension("jpg")
                guard let data = jpeg, (try? data.write(to: url)) != nil else {
                    self.exportImage(asset, call: call, original: original, baseName: baseName)
                    return
                }
                self.finishPrepare(call, url: url, name: baseName + ".jpg", resized: true)
            }
        }
    }

    private func exportImage(_ asset: PHAsset, call: CAPPluginCall, original: String, baseName: String) {
        let options = PHImageRequestOptions()
        options.isNetworkAccessAllowed = true
        options.version = .current
        options.deliveryMode = .highQualityFormat
        PHImageManager.default().requestImageDataAndOrientation(for: asset, options: options) { data, uti, _, _ in
            guard let data = data else {
                call.reject("Không đọc được ảnh")
                return
            }
            let ext = (original as NSString).pathExtension.lowercased()
            let keepOriginal = ["jpg", "jpeg", "png", "gif"].contains(ext) && uti != "public.heic" && uti != "public.heif"
            var output = data
            var fileExt = ext.isEmpty ? "jpg" : ext
            if !keepOriginal {
                // HEIC/HEIF và định dạng lạ: đổi sang JPEG (đã áp hướng xoay) để mọi thiết bị xem được
                guard let image = UIImage(data: data), let jpeg = image.jpegData(compressionQuality: 0.9) else {
                    call.reject("Không đổi được định dạng ảnh")
                    return
                }
                output = jpeg
                fileExt = "jpg"
            }
            let url = NativeMediaPlugin.exportDir.appendingPathComponent(UUID().uuidString).appendingPathExtension(fileExt)
            do {
                try output.write(to: url)
                self.finishPrepare(call, url: url, name: baseName + "." + fileExt)
            } catch {
                call.reject("Không ghi được tệp tạm")
            }
        }
    }

    private func exportVideo(_ asset: PHAsset, call: CAPPluginCall, baseName: String) {
        let options = PHVideoRequestOptions()
        options.isNetworkAccessAllowed = true
        options.deliveryMode = .highQualityFormat
        PHImageManager.default().requestExportSession(forVideo: asset, options: options, exportPreset: AVAssetExportPresetHighestQuality) { session, _ in
            guard let session = session else {
                self.copyOriginalVideo(asset, call: call, baseName: baseName)
                return
            }
            let useMp4 = session.supportedFileTypes.contains(.mp4)
            let url = NativeMediaPlugin.exportDir.appendingPathComponent(UUID().uuidString).appendingPathExtension(useMp4 ? "mp4" : "mov")
            session.outputURL = url
            session.outputFileType = useMp4 ? .mp4 : .mov
            session.shouldOptimizeForNetworkUse = true
            session.exportAsynchronously {
                if session.status == .completed {
                    self.finishPrepare(call, url: url, name: baseName + "." + url.pathExtension)
                } else {
                    try? FileManager.default.removeItem(at: url)
                    self.copyOriginalVideo(asset, call: call, baseName: baseName)
                }
            }
        }
    }

    /// Không xuất MP4 được: chép nguyên tệp gốc (thường là .MOV)
    private func copyOriginalVideo(_ asset: PHAsset, call: CAPPluginCall, baseName: String) {
        let resources = PHAssetResource.assetResources(for: asset)
        guard let resource = resources.first(where: { $0.type == .video || $0.type == .fullSizeVideo }) else {
            call.reject("Không đọc được video")
            return
        }
        let ext = (resource.originalFilename as NSString).pathExtension.lowercased()
        let url = NativeMediaPlugin.exportDir.appendingPathComponent(UUID().uuidString).appendingPathExtension(ext.isEmpty ? "mov" : ext)
        let options = PHAssetResourceRequestOptions()
        options.isNetworkAccessAllowed = true
        PHAssetResourceManager.default().writeData(for: resource, toFile: url, options: options) { error in
            if error != nil {
                call.reject("Không đọc được video")
            } else {
                self.finishPrepare(call, url: url, name: baseName + "." + url.pathExtension)
            }
        }
    }

    @objc func readChunk(_ call: CAPPluginCall) {
        let handle = call.getString("handle", "")
        guard isInsideExportDir(handle) else {
            call.reject("Mã tệp không hợp lệ")
            return
        }
        let offset = UInt64(max(0, call.getInt("offset", 0)))
        let length = min(NativeMediaPlugin.maxChunk, max(1, call.getInt("length", NativeMediaPlugin.maxChunk)))
        do {
            let file = try FileHandle(forReadingFrom: URL(fileURLWithPath: handle))
            defer { try? file.close() }
            try file.seek(toOffset: offset)
            let data = try file.read(upToCount: length) ?? Data()
            call.resolve(["data": data.base64EncodedString(), "length": data.count])
        } catch {
            call.reject("Không đọc được tệp")
        }
    }

    @objc func releaseAsset(_ call: CAPPluginCall) {
        let handle = call.getString("handle", "")
        if isInsideExportDir(handle) {
            try? FileManager.default.removeItem(atPath: handle)
        }
        call.resolve()
    }
}
