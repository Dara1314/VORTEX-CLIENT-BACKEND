package com.vortex.client.modules.impl;

import com.vortex.client.KeyHandler;
import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

public class CpsCounterModule extends VortexModule {
    public final ModuleSetting showRightClick = registerSetting(ModuleSetting.bool("showRight", "Show Right Click CPS", "Display both LMB and RMB clicks/sec", true));
    public final ModuleSetting separator = registerSetting(ModuleSetting.text("separator", "Separator", "Separator between LMB and RMB", " | "));
    public final ModuleSetting textColor = registerSetting(ModuleSetting.color("textColor", "Text Color", "CPS text color", 0xFFFFFFFF));
    public final ModuleSetting showBackground = registerSetting(ModuleSetting.bool("showBg", "Show Background", "Draw rounded translucent backdrop", true));

    public CpsCounterModule() {
        super("cps_counter", "CPS Counter", "Tracks real-time left and right clicks per second.", "cps", true, true, 12, 74, Category.HUD, Category.PVP, Category.HYPIXEL);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        int left = KeyHandler.getLeftCps();
        int right = KeyHandler.getRightCps();
        String text = showRightClick.asBool()
            ? ("CPS: " + left + separator.asString() + right)
            : ("CPS: " + left);
        int w = client.font.width(text) + 14;
        int h = 18;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        if (showBackground.asBool() && getHudBgAlpha() > 5) {
            RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
            RenderHelper.drawRoundedBorder(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0xEC4899, 140));
        }

        gfx.drawString(client.font, text, 7, 5, textColor.asColor(), true);
        gfx.pose().popPose();
    }
}
