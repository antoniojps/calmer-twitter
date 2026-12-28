// Cuts the person out of every frame in a folder: swift trailer/cutout.swift <folder>. Writes 000.png next to 000.jpg.
import CoreImage
import Foundation
import Vision

let folder = URL(fileURLWithPath: CommandLine.arguments[1])
let frames = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil).filter { $0.pathExtension == "jpg" }
let context = CIContext()
DispatchQueue.concurrentPerform(iterations: frames.count) { i in
  autoreleasepool {
    let image = CIImage(contentsOf: frames[i])!
    let request = VNGeneratePersonSegmentationRequest()
    request.qualityLevel = .accurate
    try! VNImageRequestHandler(ciImage: image).perform([request])
    let mask = CIImage(cvPixelBuffer: request.results!.first!.pixelBuffer)
    let size = image.extent.size
    let full = mask.transformed(by: CGAffineTransform(scaleX: size.width / mask.extent.width, y: size.height / mask.extent.height))
    let cut = image.applyingFilter("CIBlendWithMask", parameters: ["inputBackgroundImage": CIImage.empty(), "inputMaskImage": full])
    try! context.writePNGRepresentation(of: cut, to: frames[i].deletingPathExtension().appendingPathExtension("png"), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
  }
}
