package com.vortex.client;

import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/**
 * Runtime diagnostics and compatibility snapshot for VORTEX Debug panel & launcher inspection.
 */
public final class VortexDebugInfo {
    private static final int MAX_LOGS = 60;
    private static final List<String> ERROR_LOGS = new ArrayList<>();

    private VortexDebugInfo() {}

    public static synchronized void logError(String area, String message) {
        String line = "[" + java.time.LocalTime.now().withNano(0) + "] [" + area + "] " + message;
        ERROR_LOGS.add(line);
        while (ERROR_LOGS.size() > MAX_LOGS) {
            ERROR_LOGS.remove(0);
        }
        System.err.println("[VORTEX F1 ERROR] " + line);
    }

    public static synchronized void logInfo(String area, String message) {
        System.out.println("[VORTEX F1] [" + area + "] " + message);
    }

    public static synchronized List<String> getErrorLogs() {
        return Collections.unmodifiableList(new ArrayList<>(ERROR_LOGS));
    }

    public static String getMinecraftVersion() {
        return getModVersion("minecraft", "1.21.4");
    }

    public static String getFabricLoaderVersion() {
        return getModVersion("fabricloader", "Unknown");
    }

    public static String getFabricApiVersion() {
        return getModVersion("fabric-api", "Missing");
    }

    public static String getVortexModVersion() {
        return getModVersion("vortex_f1", "1.0.0");
    }

    public static String getDependencyStatus() {
        boolean hasLoader = FabricLoader.getInstance().isModLoaded("fabricloader");
        boolean hasApi = FabricLoader.getInstance().isModLoaded("fabric-api");
        if (hasLoader && hasApi) return "OK (Fabric Loader + Fabric API active)";
        if (!hasApi) return "DEGRADED (Fabric API missing)";
        return "WARNING";
    }

    public static String getCompatibilityStatus() {
        String mcVer = getMinecraftVersion();
        boolean mcOk = mcVer.startsWith("1.21.4");
        return mcOk ? "COMPATIBLE (MC " + mcVer + " + Java " + Runtime.version().feature() + ")"
                    : "UNVERIFIED VERSION (" + mcVer + ")";
    }

    private static String getModVersion(String modId, String fallback) {
        try {
            Optional<ModContainer> mod = FabricLoader.getInstance().getModContainer(modId);
            if (mod.isPresent()) {
                return mod.get().getMetadata().getVersion().getFriendlyString();
            }
        } catch (Throwable ignored) {}
        return fallback;
    }
}
