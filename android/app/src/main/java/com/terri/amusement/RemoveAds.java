package com.terri.amusement;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.*;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.util.ArrayList;
import java.util.List;
import java.util.Collections;
import java.util.function.Consumer;

/** Non-consumable. Only the Play owned-items query may authorize an ad or grant access. */
final class RemoveAds {
    private static final String PRODUCT = "remove_ads";
    private static final String INAPP = BillingClient.ProductType.INAPP;
    private final Activity activity;
    private final Runnable hide;
    private final BillingClient client;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<Consumer<String>> waiting = new ArrayList<>();
    private boolean checking, closed, connecting;
    private int revision;
    private PluginCall purchaseCall;
    private ProductDetails product;

    RemoveAds(Activity a, Runnable hide) {
        activity = a;
        this.hide = hide;
        client = BillingClient.newBuilder(a.getApplicationContext())
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .setListener((result, list) -> main.post(() -> {
                if (closed) return;
                hide.run();
                PluginCall call = purchaseCall;
                purchaseCall = null;
                // A previous query can predate the purchase. Never use its answer.
                invalidate();
                check(state -> {
                    if (call != null) reply(call, "free".equals(state) ? "cancelled" : state);
                });
            })).build();
    }

    void refresh() { check(state -> {}); }

    void ifFree(Runnable show) {
        check(state -> { if ("free".equals(state) && purchaseCall == null) show.run(); });
    }

    private void reply(PluginCall call, String state) {
        call.resolve(new JSObject().put("state", state));
    }

    void status(PluginCall call) {
        check(state -> {
            if (!"free".equals(state)) { reply(call, state); return; }
            var sku = QueryProductDetailsParams.Product.newBuilder()
                .setProductId(PRODUCT).setProductType(INAPP).build();
            var params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(sku)).build();
            client.queryProductDetailsAsync(params, (result, data) -> main.post(() -> {
                if (closed) return;
                if (ok(result) && !data.getProductDetailsList().isEmpty()) {
                    product = data.getProductDetailsList().get(0);
                    var offer = product.getOneTimePurchaseOfferDetails();
                    if (offer != null) {
                        call.resolve(new JSObject().put("state", "free").put("price", offer.getFormattedPrice()));
                        return;
                    }
                }
                reply(call, "unavailable");
            }));
        });
    }

    void buy(PluginCall call) {
        if (purchaseCall != null || product == null || !client.isReady() || !activity.hasWindowFocus()) {
            reply(call, "unavailable");
            return;
        }
        var offer = product.getOneTimePurchaseOfferDetails();
        if (offer == null || !offer.getFormattedPrice().equals(call.getString("price"))) {
            reply(call, "unavailable");
            return;
        }
        purchaseCall = call;
        var item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
        String token = offer.getOfferToken();
        if (token != null && !token.isEmpty()) item.setOfferToken(token);
        var flow = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(item.build())).build();
        product = null;
        if (!ok(client.launchBillingFlow(activity, flow))) {
            purchaseCall = null;
            reply(call, "unavailable");
        }
    }

    private static boolean ok(BillingResult result) {
        return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
    }

    private void check(Consumer<String> callback) {
        if (closed) return;
        waiting.add(callback);
        if (checking) return;
        checking = true;
        int current = ++revision;
        main.postDelayed(() -> {
            if (checking && current == revision) finish("unavailable");
        }, 10000);
        if (client.isReady()) query(current);
        else if (!connecting) {
            connecting = true;
            client.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult result) {
                    main.post(() -> {
                        connecting = false;
                        if (!checking || closed) return;
                        if (ok(result)) query(revision);
                        else finish("unavailable");
                    });
                }
                @Override public void onBillingServiceDisconnected() {
                    main.post(() -> { connecting = false; if (!closed) finish("unavailable"); });
                }
            });
        }
    }

    private void query(int current) {
        var params = QueryPurchasesParams.newBuilder().setProductType(INAPP).build();
        client.queryPurchasesAsync(params, (result, owned) -> main.post(() -> {
            if (closed || current != revision || !checking) return;
            if (!ok(result)) { finish("unavailable"); return; }
            for (Purchase purchase : owned) {
                if (!purchase.getProducts().contains(PRODUCT)) continue;
                if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
                    finish("pending");
                    return;
                }
                if (!purchase.isAcknowledged()) {
                    var ack = AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(purchase.getPurchaseToken()).build();
                    // Retry unacknowledged purchases on the next query/resume.
                    client.acknowledgePurchase(ack, response -> main.post(() -> {
                        if (!closed && current == revision && checking)
                            finish(ok(response) ? "owned" : "pending");
                    }));
                } else finish("owned");
                return;
            }
            finish("free");
        }));
    }

    private void invalidate() {
        checking = false;
        revision++;
    }

    private void finish(String state) {
        invalidate();
        if (!"free".equals(state)) { product = null; hide.run(); }
        var callbacks = new ArrayList<>(waiting);
        waiting.clear();
        for (var callback : callbacks) callback.accept(state);
    }

    void close() {
        closed = true;
        invalidate();
        waiting.clear();
        main.removeCallbacksAndMessages(null);
        client.endConnection();
    }
}
