// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "OfferzyCapacitor",
    platforms: [.iOS(.v15)],
    products: [.library(name: "OfferzyCapacitor", targets: ["OfferzyCapacitor"])],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", "8.0.0"..<"10.0.0")
    ],
    targets: [
        .target(
            name: "OfferzyCapacitor",
            dependencies: [.product(name: "Capacitor", package: "capacitor-swift-pm")],
            path: "ios/Sources",
            resources: [.copy("OfferzySDK/PrivacyInfo.xcprivacy")]
        )
    ]
)
