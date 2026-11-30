package si.ceyo.app;

import com.android.billingclient.api.ProductDetails;
import org.junit.Test;
import static org.junit.Assert.*;

public class TrialTermsTest {
    private ProductDetails.SubscriptionOfferDetails offer(String period, int cycles, long renewal) throws Exception {
        String json = "{\"productId\":\"ceyo_plus_monthly\",\"type\":\"subs\",\"title\":\"Ceyo\",\"name\":\"Ceyo\","
            + "\"subscriptionOfferDetails\":[{\"basePlanId\":\"monthly\",\"offerId\":\"free-trial-3d\",\"offerIdToken\":\"test\","
            + "\"pricingPhases\":[{\"billingPeriod\":\"" + period + "\",\"priceAmountMicros\":0,\"billingCycleCount\":" + cycles
            + ",\"recurrenceMode\":2},{\"billingPeriod\":\"P1M\",\"priceAmountMicros\":" + renewal
            + ",\"billingCycleCount\":0,\"recurrenceMode\":1}]}]}";
        java.lang.reflect.Constructor<ProductDetails> ctor = ProductDetails.class.getDeclaredConstructor(String.class);
        ctor.setAccessible(true);
        return ctor.newInstance(json).getSubscriptionOfferDetails().get(0);
    }
    @Test public void acceptsExactlyThreeFreeDaysBeforePaidRenewal() throws Exception {
        assertTrue(PlayOfferTerms.validTrial(offer("P3D", 1, 20000000), "monthly"));
        assertFalse(PlayOfferTerms.validTrial(offer("P7D", 1, 20000000), "monthly"));
        assertFalse(PlayOfferTerms.validTrial(offer("P3D", 2, 20000000), "monthly"));
        assertFalse(PlayOfferTerms.validTrial(offer("P3D", 1, 0), "monthly"));
    }
    private ProductDetails.SubscriptionOfferDetails halfOffer(long first, long regular, int cycles) throws Exception {
        String json = "{\"productId\":\"ceyo_plus_monthly\",\"type\":\"subs\",\"title\":\"Ceyo\",\"name\":\"Ceyo\","
            + "\"subscriptionOfferDetails\":[{\"basePlanId\":\"monthly\",\"offerId\":\"first-month-half\",\"offerIdToken\":\"test\","
            + "\"pricingPhases\":[{\"billingPeriod\":\"P1M\",\"priceCurrencyCode\":\"USD\",\"priceAmountMicros\":" + first + ",\"billingCycleCount\":" + cycles
            + ",\"recurrenceMode\":2},{\"billingPeriod\":\"P1M\",\"priceCurrencyCode\":\"USD\",\"priceAmountMicros\":" + regular + ",\"billingCycleCount\":0,\"recurrenceMode\":1}]}]}";
        java.lang.reflect.Constructor<ProductDetails> ctor = ProductDetails.class.getDeclaredConstructor(String.class);
        ctor.setAccessible(true);
        return ctor.newInstance(json).getSubscriptionOfferDetails().get(0);
    }
    @Test public void firstMonthIsHalfPriceForExactlyOneMonth() throws Exception {
        assertTrue(PlayOfferTerms.validFirstMonth(halfOffer(10000000,20000000,1)));
        assertFalse(PlayOfferTerms.validFirstMonth(halfOffer(15000000,20000000,1)));
        assertFalse(PlayOfferTerms.validFirstMonth(halfOffer(10000000,20000000,2)));
    }
    private ProductDetails.SubscriptionOfferDetails twoMonthOffer(long secondPrice) throws Exception {
        org.json.JSONArray phases = new org.json.JSONArray();
        for (int i=0; i<3; i++) phases.put(new org.json.JSONObject()
            .put("billingPeriod","P1M").put("priceCurrencyCode","USD")
            .put("priceAmountMicros",i==0?10000000:i==1?secondPrice:20000000)
            .put("billingCycleCount",i==2?0:1).put("recurrenceMode",i==2?1:2));
        String json = new org.json.JSONObject().put("productId","ceyo_plus_monthly").put("type","subs")
            .put("title","Ceyo").put("name","Ceyo")
            .put("subscriptionOfferDetails",new org.json.JSONArray().put(new org.json.JSONObject()
                .put("basePlanId","monthly").put("offerId","first-two-months").put("offerIdToken","test")
                .put("pricingPhases",phases))).toString();
        java.lang.reflect.Constructor<ProductDetails> ctor = ProductDetails.class.getDeclaredConstructor(String.class);
        ctor.setAccessible(true);
        return ctor.newInstance(json).getSubscriptionOfferDetails().get(0);
    }
    @Test public void secondMonthHasExactlySixtyPercentOff() throws Exception {
        assertTrue(PlayOfferTerms.validTwoMonths(twoMonthOffer(8000000)));
        assertFalse(PlayOfferTerms.validTwoMonths(twoMonthOffer(12000000)));
    }
}