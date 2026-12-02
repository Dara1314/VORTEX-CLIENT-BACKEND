package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

public class FpsCounterModule extends VortexModule {
    public final ModuleSetting textColor = registerSetting(ModuleSetting.color("textColor", "Text Color", "Color of FPS text", 0xFFFFFFFF));
    public final ModuleSetting showBackground = registerSetting(ModuleSetting.bool("showBg", "Show Background", "Draw translucent rounded backdrop", true));
    public final ModuleSetting prefix = registerSetting(ModuleSetting.text("prefix", "Prefix Label", "Text shown before FPS value", "FPS: "));
    public final ModuleSetting chromaLabel = registerSetting(ModuleSetting.bool("highlightGreen", "Highlight High FPS", "Tint value green at 60+ FPS", false));

    public FpsCounterModule() {
        super("fps_counter", "FPS Counter", "Displays real-time frames per second on your HUD.", "fps", true, true, 12, 12, Category.HUD, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        int fps = client.getFps();
        String label = prefix.asString() + fps;
        int w = client.font.width(label) + 14;
        int h = 18;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        if (showBackground.asBool() && getHudBgAlpha() > 5) {
            RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
            RenderHelper.drawRoundedBorder(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0xEF4444, Math.min(180, getHudBgAlpha() + 30)));
        }

        int color = chromaLabel.asBool() && fps >= 60 ? 0xFF4ADE80 : textColor.asColor();
        gfx.drawString(client.font, label, 7, 5, color, true);
        gfx.pose().popPose();
    }
}
