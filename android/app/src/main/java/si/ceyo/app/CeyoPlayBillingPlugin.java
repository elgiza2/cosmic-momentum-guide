package si.ceyo.app;

import com.android.billingclient.api.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

@CapacitorPlugin(name = "CeyoPlayBilling")
public class CeyoPlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private BillingClient client;
    private PluginCall pending;
    private String expectedProduct;
    private String requestedOffer;

    @Override public void load() {
        client = BillingClient.newBuilder(getContext()).setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }

    @PluginMethod public synchronized void purchase(PluginCall call) {
        if (pending != null) { call.reject("A purchase is already open"); return; }
        String product = call.getString("productId");
        String account = call.getString("accountId");
        if (product == null || !List.of("ceyo_plus_monthly", "ceyo_plus_yearly", "ceyo_pro_monthly", "ceyo_pro_yearly", "ceyo_ultra_monthly", "ceyo_ultra_yearly").contains(product)
            || account == null || !account.matches("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")) { call.reject("Invalid subscription request"); return; }
        pending = call;
        expectedProduct = product;
        requestedOffer = "free-trial-3d".equals(call.getString("offerId")) ? "free-trial-3d" : "first-two-months";
        if (client.isReady()) { query(product, account); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { fail("Google Play is unavailable"); return; }
                query(product, account);
            }
            @Override public void onBillingServiceDisconnected() { fail("Google Play disconnected; retry"); }
        });
    }

    private static final List<String> GIFTS = List.of("ceyo_gift_plus_monthly", "ceyo_gift_plus_yearly", "ceyo_gift_pro_monthly", "ceyo_gift_pro_yearly", "ceyo_gift_ultra_monthly", "ceyo_gift_ultra_yearly");

    /** One-time gift card purchase. A paid gift Google Play still holds unconfirmed is handed back first so the server can finish it. */
    @PluginMethod public synchronized void purchaseGift(PluginCall call) {
        if (pending != null) { call.reject("A purchase is already open"); return; }
        String product = call.getString("productId");
        String account = call.getString("accountId");
        if (product == null || !GIFTS.contains(product)
            || account == null || !account.matches("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")) { call.reject("Invalid gift request"); return; }
        pending = call;
        expectedProduct = product;
        if (client.isReady()) { resumeOrBuyGift(product, account); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { fail("Google Play is unavailable"); return; }
                resumeOrBuyGift(product, account);
            }
            @Override public void onBillingServiceDisconnected() { fail("Google Play disconnected; retry"); }
        });
    }

    private void resumeOrBuyGift(String product, String account) {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (result, purchases) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                for (Purchase purchase : purchases) {
                    if (purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED && purchase.getProducts().contains(product)) { deliver(purchase); return; }
                }
            }
            queryGift(product, account);
        });
    }

    private void queryGift(String product, String account) {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(List.of(
            QueryProductDetailsParams.Product.newBuilder().setProductId(product).setProductType(BillingClient.ProductType.INAPP).build())).build();
        client.queryProductDetailsAsync(params, (result, response) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || response.getProductDetailsList().isEmpty()) {
                fail("This gift card is not available in Google Play"); return;
            }
            ProductDetails details = response.getProductDetailsList().get(0);
            BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details);
            List<ProductDetails.OneTimePurchaseOfferDetails> offers = details.getOneTimePurchaseOfferDetailsList();
            if (offers != null && !offers.isEmpty() && offers.get(0).getOfferToken() != null) item.setOfferToken(offers.get(0).getOfferToken());
            BillingFlowParams flow = BillingFlowParams.newBuilder().setObfuscatedAccountId(account)
                .setProductDetailsParamsList(List.of(item.build())).build();
            getActivity().runOnUiThread(() -> {
                if (pending == null) return;
                BillingResult launch = client.launchBillingFlow(getActivity(), flow);
                if (launch.getResponseCode() != BillingClient.BillingResponseCode.OK) fail("Could not open Google Play checkout");
            });
        });
    }

    private synchronized void deliver(Purchase purchase) {
        if (pending == null) return;
        JSObject data = new JSObject();
        data.put("purchaseToken", purchase.getPurchaseToken());
        pending.resolve(data); pending = null; expectedProduct = null;
    }

    /** Returns this phone's Ceyo subscriptions that Google Play still marks unconfirmed, so the server can confirm them. */
    @PluginMethod public void restore(PluginCall call) {
        Runnable run = () -> client.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),
            (result, purchases) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.reject("Google Play is unavailable"); return; }
                JSArray list = new JSArray();
                for (Purchase purchase : purchases) {
                    if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED || purchase.isAcknowledged()) continue;
                    JSObject item = new JSObject();
                    item.put("purchaseToken", purchase.getPurchaseToken());
                    item.put("productId", purchase.getProducts().isEmpty() ? "" : purchase.getProducts().get(0));
                    list.put(item);
                }
                JSObject data = new JSObject();
                data.put("purchases", list);
                call.resolve(data);
            });
        if (client.isReady()) { run.run(); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.reject("Google Play is unavailable"); return; }
                run.run();
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    private void query(String product, String account) {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(List.of(
            QueryProductDetailsParams.Product.newBuilder().setProductId(product).setProductType(BillingClient.ProductType.SUBS).build())).build();
        client.queryProductDetailsAsync(params, (result, response) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || response.getProductDetailsList().isEmpty()) {
                fail("This subscription is not available in Google Play"); return;
            }
            ProductDetails details = response.getProductDetailsList().get(0);
            String base = product.endsWith("yearly") ? "yearly" : "monthly";
            ProductDetails.SubscriptionOfferDetails selected = null;
            List<ProductDetails.SubscriptionOfferDetails> offers = details.getSubscriptionOfferDetails();
            if (offers == null) { fail("No eligible subscription plan"); return; }
            for (ProductDetails.SubscriptionOfferDetails offer : offers) {
                if (!base.equals(offer.getBasePlanId())) continue;
                if (offer.getOfferId() == null) selected = offer;
            }
            if (!"free-trial-3d".equals(requestedOffer)) {
                for (ProductDetails.SubscriptionOfferDetails offer : offers) {
                    if (base.equals(offer.getBasePlanId()) && "first-month-half".equals(offer.getOfferId()) && PlayOfferTerms.validFirstMonth(offer)) selected = offer;
                }
            }
            for (ProductDetails.SubscriptionOfferDetails offer : offers) {
                if (base.equals(offer.getBasePlanId()) && requestedOffer.equals(offer.getOfferId())
                    && ("free-trial-3d".equals(requestedOffer) ? PlayOfferTerms.validTrial(offer, base) : PlayOfferTerms.validTwoMonths(offer))) {
                    selected = offer; break;
                }
            }
            if (selected == null) { fail("No eligible subscription plan"); return; }
            BillingFlowParams flow = BillingFlowParams.newBuilder().setObfuscatedAccountId(account)
                .setProductDetailsParamsList(List.of(BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(details).setOfferToken(selected.getOfferToken()).build())).build();
            getActivity().runOnUiThread(() -> {
                if (pending == null) return;
                BillingResult launch = client.launchBillingFlow(getActivity(), flow);
                if (launch.getResponseCode() != BillingClient.BillingResponseCode.OK) fail("Could not open Google Play checkout");
            });
        });
    }

    @Override public synchronized void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        if (pending == null) return;
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || purchases == null) {
            fail(result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED ? "Purchase cancelled" : "Purchase unavailable; retry"); return;
        }
        for (Purchase purchase : purchases) {
            if (!purchase.getProducts().contains(expectedProduct)) continue;
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) { fail("Payment pending in Google Play"); return; }
            JSObject data = new JSObject();
            data.put("purchaseToken", purchase.getPurchaseToken());
            pending.resolve(data); pending = null; expectedProduct = null; return;
        }
        fail("No matching purchase returned");
    }

    private synchronized void fail(String message) {
        if (pending != null) pending.reject(message);
        pending = null; expectedProduct = null;
    }
    @Override protected void handleOnDestroy() {
        fail("Checkout closed");
        if (client != null) client.endConnection();
    }
}