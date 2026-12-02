package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

public class ArmorBarModule extends VortexModule {
    public final ModuleSetting barColor = registerSetting(ModuleSetting.color("barColor", "Bar Color", "Fill color for armor protection meter", 0xFF38BDF8));
    public final ModuleSetting showNumbers = registerSetting(ModuleSetting.bool("showNumbers", "Show Armor Points", "Display numeric protection score (e.g. 20/20)", true));

    public ArmorBarModule() {
        super("armor_bar", "Armor Bar", "Renders a sleek VORTEX armor protection meter HUD bar.", "armor_bar", false, true, 12, 382, Category.HUD, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        if (client.player == null && !previewMode) return;
        int armor = client.player != null ? client.player.getArmorValue() : 20;
        if (armor <= 0 && !previewMode) return;

        int w = 112;
        int h = 16;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, Math.max(100, getHudBgAlpha())));
        int barW = w - 8;
        int fillW = Math.round(barW * Math.min(1f, armor / 20f));
        RenderHelper.drawRoundedRect(gfx, 4, 4, barW, 8, 2, 0xAA1E1B2E);
        if (fillW > 0) {
            RenderHelper.drawRoundedRect(gfx, 4, 4, fillW, 8, 2, barColor.asColor());
        }
        if (showNumbers.asBool()) {
            String txt = armor + "/20";
            RenderHelper.drawScaledText(gfx, client.font, txt, w - client.font.width(txt) * 0.75f - 5, 5, 0.75f, 0xFFFFFFFF, true);
        }

        gfx.pose().popPose();
    }
}
