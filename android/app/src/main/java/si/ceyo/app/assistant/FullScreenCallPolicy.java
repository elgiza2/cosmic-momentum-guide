package si.ceyo.app.assistant;

/** Android's full-screen grant is not permission to launch arbitrary background screens. */
public final class FullScreenCallPolicy {
    public static boolean canLaunch(int sdk, boolean fullScreenGrant, boolean visible, boolean overlayGrant) {
        return (sdk < 34 || fullScreenGrant) && (visible || overlayGrant);
    }
}