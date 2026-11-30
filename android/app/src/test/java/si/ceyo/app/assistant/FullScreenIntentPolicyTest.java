package si.ceyo.app.assistant;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import org.junit.Test;

public class FullScreenIntentPolicyTest {
    @Test public void android14RequiresFullScreenGrant() { assertFalse(FullScreenCallPolicy.canLaunch(34, false, true, true)); }
    @Test public void backgroundWithoutOverlayUsesNotificationOnly() { assertFalse(FullScreenCallPolicy.canLaunch(36, true, false, false)); }
    @Test public void grantedOverlayAllowsIncomingScreen() { assertTrue(FullScreenCallPolicy.canLaunch(36, true, false, true)); }
    @Test public void visibleAppAllowsIncomingScreen() { assertTrue(FullScreenCallPolicy.canLaunch(33, false, true, false)); }
}
