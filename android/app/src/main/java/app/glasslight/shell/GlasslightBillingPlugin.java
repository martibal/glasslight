package app.glasslight.shell;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONException;

/**
 * Google Play Billing for one-time products (lumen packs).
 *
 * The game grants a purchase first and consumes it afterwards, so nothing is lost if the app
 * dies in between: on the next start `owned()` returns the purchase again, the game sees it has
 * already booked it, and consumes it. Grant and consume are keyed by the full purchase token.
 */
@CapacitorPlugin(name = "GlasslightBilling")
public class GlasslightBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient client;
    private final Map<String, ProductDetails> details = new HashMap<>();
    private PluginCall pendingBuy;

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    private interface Ready {
        void run();
    }

    private void connected(PluginCall call, Ready then) {
        if (client.isReady()) {
            then.run();
            return;
        }
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) then.run();
                else reject(call, result);
            }

            @Override
            public void onBillingServiceDisconnected() {
                // enableAutoServiceReconnection reconnects on the next call
            }
        });
    }

    private static void reject(PluginCall call, BillingResult result) {
        JSObject data = new JSObject();
        data.put("code", result.getResponseCode());
        data.put("message", result.getDebugMessage());
        call.reject(codeName(result.getResponseCode()), String.valueOf(result.getResponseCode()), data);
    }

    private static String codeName(int code) {
        switch (code) {
            case BillingClient.BillingResponseCode.USER_CANCELED: return "cancelled";
            case BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED: return "already_owned";
            case BillingClient.BillingResponseCode.BILLING_UNAVAILABLE: return "unavailable";
            case BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE: return "offline";
            case BillingClient.BillingResponseCode.NETWORK_ERROR: return "offline";
            case BillingClient.BillingResponseCode.ITEM_UNAVAILABLE: return "item_unavailable";
            default: return "error";
        }
    }

    private static JSObject toJs(Purchase p) {
        JSObject o = new JSObject();
        o.put("orderId", p.getOrderId());
        o.put("token", p.getPurchaseToken());
        o.put("time", p.getPurchaseTime());
        o.put("state", p.getPurchaseState() == Purchase.PurchaseState.PURCHASED ? "purchased" : "pending");
        o.put("acknowledged", p.isAcknowledged());
        JSArray ids = new JSArray();
        for (String id : p.getProducts()) ids.put(id);
        o.put("products", ids);
        return o;
    }

    @PluginMethod
    public void products(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null || ids.length() == 0) {
            call.reject("ids missing");
            return;
        }
        connected(call, () -> {
            List<QueryProductDetailsParams.Product> list = new ArrayList<>();
            try {
                for (Object id : ids.toList()) {
                    list.add(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(String.valueOf(id))
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build());
                }
            } catch (JSONException e) {
                call.reject("ids invalid");
                return;
            }
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(list).build();
            client.queryProductDetailsAsync(params, (result, res) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    reject(call, result);
                    return;
                }
                JSArray out = new JSArray();
                for (ProductDetails d : res.getProductDetailsList()) {
                    details.put(d.getProductId(), d);
                    ProductDetails.OneTimePurchaseOfferDetails offer = d.getOneTimePurchaseOfferDetails();
                    JSObject o = new JSObject();
                    o.put("id", d.getProductId());
                    o.put("title", d.getName());
                    o.put("price", offer != null ? offer.getFormattedPrice() : "");
                    o.put("micros", offer != null ? offer.getPriceAmountMicros() : 0);
                    o.put("currency", offer != null ? offer.getPriceCurrencyCode() : "");
                    out.put(o);
                }
                JSObject ret = new JSObject();
                ret.put("products", out);
                call.resolve(ret);
            });
        });
    }

    @PluginMethod
    public void buy(PluginCall call) {
        String id = call.getString("id");
        ProductDetails d = id == null ? null : details.get(id);
        if (d == null) {
            call.reject("unknown product, call products() first", "item_unavailable");
            return;
        }
        if (pendingBuy != null) {
            call.reject("a purchase is already in progress", "busy");
            return;
        }
        connected(call, () -> {
            List<BillingFlowParams.ProductDetailsParams> list = new ArrayList<>();
            list.add(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build());
            BillingFlowParams params = BillingFlowParams.newBuilder().setProductDetailsParamsList(list).build();
            pendingBuy = call;
            call.setKeepAlive(true);
            getActivity().runOnUiThread(() -> {
                BillingResult r = client.launchBillingFlow(getActivity(), params);
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) finishBuy(r, null);
            });
        });
    }

    @Override
    public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        // The answer to a buy() call goes to that call only, so the game handles it once (T6.3).
        boolean answered = pendingBuy != null;
        finishBuy(result, purchases);
        // A purchase that completes later (pending payment) or outside a buy() call is
        // announced to the game, which books and finishes it.
        if (!answered && result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
            JSArray list = new JSArray();
            for (Purchase p : purchases) list.put(toJs(p));
            JSObject ev = new JSObject();
            ev.put("purchases", list);
            notifyListeners("purchases", ev, true);
        }
    }

    private void finishBuy(BillingResult result, List<Purchase> purchases) {
        PluginCall call = pendingBuy;
        if (call == null) return;
        pendingBuy = null;
        call.setKeepAlive(false);
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            reject(call, result);
            return;
        }
        JSArray list = new JSArray();
        if (purchases != null) for (Purchase p : purchases) list.put(toJs(p));
        JSObject ret = new JSObject();
        ret.put("purchases", list);
        call.resolve(ret);
    }

    @PluginMethod
    public void owned(PluginCall call) {
        connected(call, () -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build();
            client.queryPurchasesAsync(params, (result, purchases) -> {
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    reject(call, result);
                    return;
                }
                JSArray list = new JSArray();
                for (Purchase p : purchases) list.put(toJs(p));
                JSObject ret = new JSObject();
                ret.put("purchases", list);
                call.resolve(ret);
            });
        });
    }

    /** Consumable: lumen packs can be bought again. */
    @PluginMethod
    public void consume(PluginCall call) {
        String token = call.getString("token");
        if (token == null) {
            call.reject("token missing");
            return;
        }
        connected(call, () -> client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(), (result, t) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) call.resolve();
            else reject(call, result);
        }));
    }

    /** One-off entitlement (for example the starter pack): kept, only acknowledged. */
    @PluginMethod
    public void acknowledge(PluginCall call) {
        String token = call.getString("token");
        if (token == null) {
            call.reject("token missing");
            return;
        }
        connected(call, () -> client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), result -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) call.resolve();
            else reject(call, result);
        }));
    }

    /**
     * The purchase journal (T6.1): app storage, written with AtomicFile, which writes a new file,
     * syncs it to disk (fsync) and only then replaces the old one. A write cut off by a crash or
     * power loss leaves the previous journal intact. Resolves only when the data is on disk.
     */
    private AtomicFile journalFile() {
        File dir = new File(getContext().getFilesDir(), "billing");
        if (!dir.exists()) dir.mkdirs();
        return new AtomicFile(new File(dir, "journal.json"));
    }

    @PluginMethod
    public void readJournal(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            ret.put("data", new String(journalFile().readFully(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            ret.put("data", "[]"); // no journal yet
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void writeJournal(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("data missing");
            return;
        }
        AtomicFile f = journalFile();
        FileOutputStream out = null;
        try {
            out = f.startWrite();
            out.write(data.getBytes(StandardCharsets.UTF_8));
            f.finishWrite(out); // flushes and fsyncs before the rename
            call.resolve();
        } catch (IOException e) {
            if (out != null) f.failWrite(out);
            call.reject("journal not written", "io");
        }
    }
}
