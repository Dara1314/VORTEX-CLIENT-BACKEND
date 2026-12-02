package com.vortex.client;

import com.vortex.client.modules.VortexModule;
import com.vortex.client.modules.impl.AutoHideHudModule;
import com.vortex.client.modules.impl.CrosshairModule;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

/**
 * Optimized single-pass in-game HUD renderer for all active VORTEX modules.
 */
public final class HudRenderer {
    private HudRenderer() {}

    public static void renderInGameHud(GuiGraphics gfx, DeltaTracker deltaTracker) {
        Minecraft client = Minecraft.getInstance();
        if (client == null || client.options.hideGui) return;
        if (client.screen instanceof HudEditorScreen) return; // Editor renders interactive preview itself

        float tickDelta = deltaTracker.getGameTimeDeltaPartialTick(false);
        boolean previewAll = client.screen instanceof VortexMenuScreen;

        // Custom Crosshair
        CrosshairModule crosshair = ModuleManager.getInstance().get(CrosshairModule.class);
        if (crosshair != null && crosshair.isEnabled() && client.screen == null && !client.options.getCameraType().isMirrored()) {
            crosshair.renderCustomCrosshair(gfx, gfx.guiWidth(), gfx.guiHeight());
        }

        // Auto Hide HUD check
        AutoHideHudModule autoHide = ModuleManager.getInstance().get(AutoHideHudModule.class);
        if (autoHide != null && autoHide.shouldDimHud() && autoHide.getEffectiveOpacityMultiplier() <= 0.01f && !previewAll) {
            return;
        }

        for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
            if (!mod.isHudElement() || !mod.isEnabled()) continue;
            try {
                mod.renderHud(gfx, client, tickDelta, previewAll);
            } catch (Throwable t) {
                VortexDebugInfo.logError("HudRender:" + mod.getId(), t.getMessage());
            }
        }
    }
}
