package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

public class AttackIndicatorModule extends VortexModule {
    public final ModuleSetting hideVanilla = registerSetting(ModuleSetting.bool("hideVanilla", "Hide Vanilla Indicator", "Suppress default crosshair cooldown indicator", false));
    public final ModuleSetting showHudBar = registerSetting(ModuleSetting.bool("showHudBar", "Custom VORTEX Charge Bar", "Render sleek attack recharge meter widget", true));
    public final ModuleSetting readyColor = registerSetting(ModuleSetting.color("readyColor", "Ready Bar Color", "Color when attack cooldown reaches 100%", 0xFF22C55E));

    public AttackIndicatorModule() {
        super("attack_indicator", "Attack Indicator", "Customizes attack cooldown progress display cleanly.", "attack_indicator", false, true, 160, 415, Category.HUD, Category.PVP);
    }

    public boolean shouldHideVanilla() {
        return isEnabled() && hideVanilla.asBool();
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        if (!showHudBar.asBool() || (client.player == null && !previewMode)) return;
        float strength = client.player != null ? client.player.getAttackStrengthScale(0f) : 0.85f;
        if (strength >= 0.999f && !previewMode) return;

        int w = 96;
        int h = 14;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);
        RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 3, RenderHelper.withAlpha(0x0E0C16, Math.max(100, getHudBgAlpha())));
        int fillW = Math.round((w - 6) * Math.min(1f, strength));
        int col = strength >= 0.99f ? readyColor.asColor() : 0xFFEF4444;
        if (fillW > 0) RenderHelper.drawRoundedRect(gfx, 3, 3, fillW, 8, 2, col);
        gfx.pose().popPose();
    }
}
