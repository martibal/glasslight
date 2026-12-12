package __APP_PACKAGE__;

import java.io.File;
import java.io.IOException;

/** Move the complete slot directory on the same private filesystem, without copying partial state. */
final class SlotDirectory {
    static void migrate(File legacy, File target, boolean targetReady) throws IOException {
        if (target.exists() && !target.isDirectory()) throw new IOException("Invalid target slot directory");
        if (!legacy.exists()) return;
        if (!legacy.isDirectory()) throw new IOException("Invalid legacy slot directory");
        String[] oldNames = legacy.list();
        if (oldNames == null) throw new IOException("Cannot inspect legacy slots");
        if (oldNames.length == 0) return;
        if (target.exists()) {
            String[] names = target.list();
            if (names == null) throw new IOException("Cannot inspect target slots");
            // Android restore or an already initialized new store takes precedence. Never overwrite it.
            if (targetReady) return;
            if (names.length != 0) throw new IOException("Conflicting uninitialized slot directories");
            if (!target.delete()) throw new IOException("Cannot remove empty target slot directory");
        }
        // Both paths are inside the same app-private data filesystem. Failure leaves legacy intact.
        if (!legacy.renameTo(target)) throw new IOException("Cannot migrate legacy slot directory");
    }
    private SlotDirectory() {}
}
