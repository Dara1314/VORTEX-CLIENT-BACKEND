package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

public class CrosshairModule extends VortexModule {
    public final ModuleSetting style = registerSetting(ModuleSetting.choice("style", "Crosshair Shape", "Plus, Dot, Circle, or T-Shape", "Plus", "Plus", "Dot", "Circle", "T-Shape"));
    public final ModuleSetting size = registerSetting(ModuleSetting.intSlider("size", "Arm Size", "Length of crosshair arms in pixels", 6, 2, 16));
    public final ModuleSetting thickness = registerSetting(ModuleSetting.intSlider("thickness", "Thickness", "Line thickness in pixels", 2, 1, 4));
    public final ModuleSetting gap = registerSetting(ModuleSetting.intSlider("gap", "Center Gap", "Spacing around center pixel", 2, 0, 8));
    public final ModuleSetting centerDot = registerSetting(ModuleSetting.bool("centerDot", "Center Dot", "Draw pixel dot at exact center", false));
    public final ModuleSetting color = registerSetting(ModuleSetting.color("color", "Crosshair Color", "ARGB color for custom crosshair", 0xFF22C55E));

    public CrosshairModule() {
        super("crosshair", "Crosshair", "Replaces the vanilla crosshair with customizable precision styles and colors.", "crosshair", false, false, 0, 0, Category.HUD, Category.PVP);
    }

    public void renderCustomCrosshair(GuiGraphics gfx, int screenW, int screenH) {
        int cx = screenW / 2;
        int cy = screenH / 2;
        int sz = size.asInt();
        int th = thickness.asInt();
        int gp = gap.asInt();
        int col = color.asColor();
        int halfTh = th / 2;

        String st = style.asString();
        if ("Dot".equals(st)) {
            int r = Math.max(1, th);
            RenderHelper.drawRoundedRect(gfx, cx - r, cy - r, r * 2, r * 2, r, col);
            return;
        }
        if ("Circle".equals(st)) {
            int r = Math.max(3, sz);
            RenderHelper.drawRoundedBorder(gfx, cx - r, cy - r, r * 2, r * 2, r, col);
            if (centerDot.asBool()) gfx.fill(cx - 1, cy - 1, cx + 1, cy + 1, col);
            return;
        }

        // Left, Right, Bottom
        gfx.fill(cx - gp - sz, cy - halfTh, cx - gp, cy - halfTh + th, col);
        gfx.fill(cx + gp, cy - halfTh, cx + gp + sz, cy - halfTh + th, col);
        gfx.fill(cx - halfTh, cy + gp, cx - halfTh + th, cy + gp + sz, col);
        if (!"T-Shape".equals(st)) {
            gfx.fill(cx - halfTh, cy - gp - sz, cx - halfTh + th, cy - gp, col);
        }
        if (centerDot.asBool()) {
            gfx.fill(cx - halfTh, cy - halfTh, cx - halfTh + th, cy - halfTh + th, col);
        }
    }
}
