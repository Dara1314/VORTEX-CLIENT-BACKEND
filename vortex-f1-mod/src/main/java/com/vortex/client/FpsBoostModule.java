package com.vortex.client;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import net.minecraft.client.CloudStatus;
import net.minecraft.client.Minecraft;
import net.minecraft.server.level.ParticleStatus;

/**
 * Aggressive FPS Boost module that optimizes VSync, framerate cap, clouds,
 * entity shadows, particles, and biome blend for maximum FPS.
 */
public class FpsBoostModule extends VortexModule {
    public FpsBoostModule() {
        super("fps_boost", "FPS Boost", "Maximizes FPS (VSync off, max cap, minimal particles, shadows off).", "FPS", true, false, 0f, 0f, Category.SETTINGS);
    }

    @Override
    public void onTick(Minecraft mc) {
        if (!isEnabled() || mc == null || mc.options == null) return;
        if (Boolean.TRUE.equals(mc.options.enableVsync().get())) {
            mc.options.enableVsync().set(false);
        }
        if (mc.options.framerateLimit().get() < 260) {
            mc.options.framerateLimit().set(260);
        }
        if (Boolean.TRUE.equals(mc.options.entityShadows().get())) {
            mc.options.entityShadows().set(false);
        }
        if (mc.options.cloudStatus().get() != CloudStatus.OFF) {
            mc.options.cloudStatus().set(CloudStatus.OFF);
        }
        if (mc.options.particles().get() != ParticleStatus.MINIMAL) {
            mc.options.particles().set(ParticleStatus.MINIMAL);
        }
        if (mc.options.biomeBlendRadius().get() > 0) {
            mc.options.biomeBlendRadius().set(0);
        }
    }
}
