package com.vortex.client;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.modules.impl.*;
import net.minecraft.client.Minecraft;

import java.util.*;

/**
 * Central registry & query service for all VORTEX F1 modules.
 */
public final class ModuleManager {
    private static final ModuleManager INSTANCE = new ModuleManager();
    private final Map<String, VortexModule> modules = new LinkedHashMap<>();

    private ModuleManager() {
        register(new CameraModule());
        register(new AnimationsModule());
        register(new ArmorBarModule());
        register(new ArmorStatusModule());
        register(new AttackIndicatorModule());
        register(new BlockOverlayModule());
        register(new BlockIndicatorModule());
        register(new BossBarModule());
        register(new FpsCounterModule());
        register(new FpsBoostModule());
        register(new CpsCounterModule());
        register(new KeystrokesModule());
        register(new PotionEffectsModule());
        register(new CrosshairModule());
        register(new CoordinatesModule());
        register(new PingDisplayModule());
        register(new ScoreboardModule());
        register(new ZoomModule());
        register(new UhcOverlayModule());
        register(new BackpacksModule());
        register(new AutoTextModule());
        register(new AutoHideHudModule());
    }

    public static ModuleManager getInstance() {
        return INSTANCE;
    }

    private void register(VortexModule module) {
        modules.put(module.getId(), module);
    }

    public Collection<VortexModule> getAllModules() {
        return modules.values();
    }

    public VortexModule getModule(String id) {
        return modules.get(id);
    }

    @SuppressWarnings("unchecked")
    public <T extends VortexModule> T get(Class<T> clazz) {
        for (VortexModule m : modules.values()) {
            if (clazz.isInstance(m)) return (T) m;
        }
        return null;
    }

    public List<VortexModule> query(Category category, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        List<VortexModule> result = new ArrayList<>();
        for (VortexModule m : modules.values()) {
            if (!m.belongsTo(category)) continue;
            if (!q.isEmpty()) {
                boolean match = m.getName().toLowerCase(Locale.ROOT).contains(q)
                    || m.getDescription().toLowerCase(Locale.ROOT).contains(q)
                    || m.getId().toLowerCase(Locale.ROOT).contains(q);
                if (!match) continue;
            }
            result.add(m);
        }
        return result;
    }

    public int countActiveModules() {
        int c = 0;
        for (VortexModule m : modules.values()) {
            if (m.isEnabled()) c++;
        }
        return c;
    }

    public void tick(Minecraft client) {
        for (VortexModule m : modules.values()) {
            if (m.isEnabled()) {
                try {
                    m.onTick(client);
                } catch (Throwable t) {
                    VortexDebugInfo.logError("Tick:" + m.getId(), t.getMessage());
                }
            }
        }
    }

    public void resetAllHudPositions() {
        for (VortexModule m : modules.values()) {
            m.resetHudPosition();
        }
    }

    public void resetAllModules() {
        for (VortexModule m : modules.values()) {
            m.resetAll();
        }
    }
}
