package io.offerzy.capacitor;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import io.offerzy.LogLevel;
import io.offerzy.Offerzy;
import io.offerzy.OfferzyError;
import io.offerzy.OfferzyListener;
import io.offerzy.OfferzyReward;
import io.offerzy.ShowOptions;
import java.util.Locale;
import org.json.JSONObject;

@CapacitorPlugin(name = "Offerzy")
public class OfferzyPlugin extends Plugin implements OfferzyListener {
    @Override
    public void load() {
        Offerzy.setListener(this);
    }

    @Override
    protected void handleOnDestroy() {
        // Only this plugin's own listener: a replacement bridge can load, and set its own, before the
        // previous activity is destroyed.
        Offerzy.removeListener(this);
        super.handleOnDestroy();
    }

    @PluginMethod
    public void configure(PluginCall call) {
        Offerzy.configure(getContext(), call.getString("placementKey", ""));
        call.resolve();
    }

    @PluginMethod
    public void setUser(PluginCall call) {
        Offerzy.setUser(call.getString("userId"));
        call.resolve();
    }

    @PluginMethod
    public void show(PluginCall call) {
        ShowOptions options = new ShowOptions(
            call.getString("offerId"), call.getString("sub1"), call.getString("sub2"),
            call.getString("sub3"), call.getString("sub4"), call.getString("sub5")
        );
        getBridge().executeOnMainThread(() -> {
            Activity activity = getActivity();
            if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
                sendError("NO_ACTIVITY", "Show the offerwall from an active screen.", true);
                call.resolve(new JSObject().put("opened", false));
                return;
            }
            call.resolve(new JSObject().put("opened", Offerzy.show(activity, options)));
        });
    }

    @PluginMethod
    public void close(PluginCall call) {
        Offerzy.close();
        call.resolve();
    }

    @PluginMethod
    public void isShowing(PluginCall call) {
        call.resolve(new JSObject().put("showing", Offerzy.isShowing()));
    }

    @PluginMethod
    public void setLogLevel(PluginCall call) {
        String level = call.getString("level", "error");
        try {
            Offerzy.setLogLevel(LogLevel.valueOf(level.toUpperCase(Locale.ROOT)));
        } catch (IllegalArgumentException invalid) {
            Offerzy.setLogLevel(LogLevel.ERROR);
        }
        call.resolve();
    }

    @PluginMethod
    public void nativeVersion(PluginCall call) {
        call.resolve(new JSObject().put("version", Offerzy.VERSION));
    }

    @Override
    public void onOpened() {
        notifyListeners("opened", new JSObject());
    }

    @Override
    public void onClosed() {
        notifyListeners("closed", new JSObject());
    }

    @Override
    public void onReward(OfferzyReward reward) {
        JSObject data = new JSObject();
        data.put("amount", reward.getAmount());
        data.put("currency", reward.getCurrency());
        data.put("offerName", reward.getOfferName() == null ? JSONObject.NULL : reward.getOfferName());
        notifyListeners("reward", data);
    }

    @Override
    public void onError(OfferzyError error) {
        sendError(error.getCode().name(), error.getMessage(), error.isRetryable());
    }

    private void sendError(String code, String message, boolean retryable) {
        JSObject data = new JSObject();
        data.put("code", code);
        data.put("message", message);
        data.put("retryable", retryable);
        notifyListeners("error", data);
    }
}
