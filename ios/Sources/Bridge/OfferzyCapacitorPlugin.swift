import Capacitor
import Foundation

@objc(OfferzyCapacitorPlugin)
public final class OfferzyCapacitorPlugin: CAPPlugin, CAPBridgedPlugin, OfferzyDelegate {
    public let identifier = "OfferzyCapacitorPlugin"
    public let jsName = "Offerzy"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "configure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setUser", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "close", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isShowing", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setLogLevel", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "nativeVersion", returnType: CAPPluginReturnPromise)
    ]

    public override func load() {
        // The bridge owns the plugin. The SDK holds its delegate weakly.
        Offerzy.delegate = self
    }

    @objc public func configure(_ call: CAPPluginCall) {
        Offerzy.configure(placementKey: call.getString("placementKey") ?? "")
        call.resolve()
    }

    @objc public func setUser(_ call: CAPPluginCall) {
        Offerzy.setUser(call.getString("userId"))
        call.resolve()
    }

    @objc public func show(_ call: CAPPluginCall) {
        let options = ShowOptions(
            offerId: call.getString("offerId"),
            sub1: call.getString("sub1"),
            sub2: call.getString("sub2"),
            sub3: call.getString("sub3"),
            sub4: call.getString("sub4"),
            sub5: call.getString("sub5")
        )
        DispatchQueue.main.async {
            call.resolve(["opened": Offerzy.show(from: self.bridge?.viewController, options: options)])
        }
    }

    @objc public func close(_ call: CAPPluginCall) {
        Offerzy.close()
        call.resolve()
    }

    @objc public func isShowing(_ call: CAPPluginCall) {
        call.resolve(["showing": Offerzy.isShowing])
    }

    @objc public func setLogLevel(_ call: CAPPluginCall) {
        switch call.getString("level") {
        case "none": Offerzy.setLogLevel(.none)
        case "info": Offerzy.setLogLevel(.info)
        case "debug": Offerzy.setLogLevel(.debug)
        default: Offerzy.setLogLevel(.error)
        }
        call.resolve()
    }

    @objc public func nativeVersion(_ call: CAPPluginCall) {
        call.resolve(["version": Offerzy.version])
    }

    public func offerzyDidOpen() {
        notifyListeners("opened", data: [:])
    }

    public func offerzyDidClose() {
        notifyListeners("closed", data: [:])
    }

    public func offerzyDidReward(_ reward: OfferzyReward) {
        notifyListeners("reward", data: [
            "amount": reward.amount,
            "currency": reward.currency,
            "offerName": reward.offerName as Any? ?? NSNull()
        ])
    }

    public func offerzyDidFail(_ error: OfferzyError) {
        notifyListeners("error", data: [
            "code": error.codeName, "message": error.message, "retryable": error.isRetryable
        ])
    }
}
