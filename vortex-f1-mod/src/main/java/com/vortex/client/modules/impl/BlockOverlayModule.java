package com.vortex.client.modules.impl;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

public class BlockOverlayModule extends VortexModule {
    public final ModuleSetting outlineColor = registerSetting(ModuleSetting.color("outlineColor", "Outline Color", "RGBA highlight color for targeted block edges", 0xFFEF4444));
    public final ModuleSetting chromaOverlay = registerSetting(ModuleSetting.bool("chroma", "Pulse Highlight", "Smoothly pulse outline brightness", false));

    public BlockOverlayModule() {
        super("block_overlay", "Block Overlay", "Highlights the targeted block outline with customizable VORTEX colors.", "block_overlay", true, false, 0, 0, Category.HUD, Category.PVP);
    }

    public int getActiveOutlineColor() {
        int c = outlineColor.asColor();
        if (!chromaOverlay.asBool()) return c;
        float pulse = 0.65f + 0.35f * (float) Math.sin(System.currentTimeMillis() / 220.0);
        int r = Math.min(255, Math.round(((c >> 16) & 0xFF) * pulse));
        int g = Math.min(255, Math.round(((c >> 8) & 0xFF) * pulse));
        int b = Math.min(255, Math.round((c & 0xFF) * pulse));
        return (c & 0xFF000000) | (r << 16) | (g << 8) | b;
    }
}
