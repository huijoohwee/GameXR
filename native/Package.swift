// swift-tools-version: 6.3

import PackageDescription

let package = Package(
    name: "GameXRNative",
    platforms: [
        .iOS(.v18),
        .visionOS(.v2),
        .macOS(.v15)
    ],
    products: [
        .library(name: "GameXRNative", targets: ["GameXRNative"])
    ],
    dependencies: [
        .package(
            url: "https://github.com/huijoohwee/knowgrph.git",
            revision: "541cc3d9efe53b92097c1984c2f41f6cc31868c7"
        )
    ],
    targets: [
        .target(
            name: "GameXRNative",
            dependencies: [
                .product(name: "AgenticGraphSpatialCore", package: "knowgrph"),
                .product(name: "AgenticGraphRealityKitFlight", package: "knowgrph")
            ]
        ),
        .testTarget(
            name: "GameXRNativeTests",
            dependencies: [
                "GameXRNative",
                .product(name: "AgenticGraphSpatialCore", package: "knowgrph")
            ]
        )
    ],
    swiftLanguageModes: [.v6]
)
