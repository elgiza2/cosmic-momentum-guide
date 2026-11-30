package si.ceyo.app;

import com.android.billingclient.api.ProductDetails;
import java.util.List;

/** Store pricing validation, independent of activity and bridge lifecycle. */
final class PlayOfferTerms {
    private PlayOfferTerms() {}
    static boolean validTrial(ProductDetails.SubscriptionOfferDetails offer, String base) {
        List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
        if (phases.size() != 2) return false;
        ProductDetails.PricingPhase free = phases.get(0), renewal = phases.get(1);
        return "P3D".equals(free.getBillingPeriod()) && free.getPriceAmountMicros() == 0 && free.getBillingCycleCount() == 1
            && free.getRecurrenceMode() == ProductDetails.RecurrenceMode.FINITE_RECURRING
            && renewal.getPriceAmountMicros() > 0
            && renewal.getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING
            && ("yearly".equals(base) ? "P1Y" : "P1M").equals(renewal.getBillingPeriod());
    }

    static boolean validFirstMonth(ProductDetails.SubscriptionOfferDetails offer) {
        List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
        if (phases.size() != 2) return false;
        ProductDetails.PricingPhase first = phases.get(0), regular = phases.get(1);
        return "P1M".equals(first.getBillingPeriod()) && first.getBillingCycleCount() == 1
            && first.getRecurrenceMode() == ProductDetails.RecurrenceMode.FINITE_RECURRING
            && "P1M".equals(regular.getBillingPeriod()) && regular.getPriceAmountMicros() > 0
            && regular.getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING
            && first.getPriceCurrencyCode().equals(regular.getPriceCurrencyCode())
            && Math.abs(first.getPriceAmountMicros() * 2 - regular.getPriceAmountMicros()) <= 10000;
    }

    static boolean validTwoMonths(ProductDetails.SubscriptionOfferDetails offer) {
        List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
        if (phases.size() != 3) return false;
        ProductDetails.PricingPhase regular = phases.get(2);
        if (!"P1M".equals(regular.getBillingPeriod()) || regular.getPriceAmountMicros() <= 0
            || regular.getRecurrenceMode() != ProductDetails.RecurrenceMode.INFINITE_RECURRING) return false;
        for (int i = 0; i < 2; i++) {
            ProductDetails.PricingPhase phase = phases.get(i);
            if (!"P1M".equals(phase.getBillingPeriod()) || phase.getBillingCycleCount() != 1
                || phase.getRecurrenceMode() != ProductDetails.RecurrenceMode.FINITE_RECURRING
                || !phase.getPriceCurrencyCode().equals(regular.getPriceCurrencyCode())
                || Math.abs(phase.getPriceAmountMicros() - Math.round(regular.getPriceAmountMicros() * (i == 0 ? 0.5 : 0.4))) > 10000) return false;
        }
        return true;
    }

}
