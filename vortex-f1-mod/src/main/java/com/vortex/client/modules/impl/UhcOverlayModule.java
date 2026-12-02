package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

public class UhcOverlayModule extends VortexModule {
    public final ModuleSetting trackGapples = registerSetting(ModuleSetting.bool("trackGapples", "Count Golden Apples", "Show total Golden Apples in inventory", true));
    public final ModuleSetting trackGold = registerSetting(ModuleSetting.bool("trackGold", "Count Gold Ingots", "Show Gold Ingot & Nugget reserve", true));
    public final ModuleSetting showAbsorption = registerSetting(ModuleSetting.bool("showAbsorption", "Absorption Hearts", "Highlight active yellow absorption HP", true));

    public UhcOverlayModule() {
        super("uhc_overlay", "UHC Overlay", "Displays UHC healing resources (Golden Apples, Gold, Absorption HP) on HUD.", "uhc", false, true, 12, 330, Category.HUD, Category.HYPIXEL, Category.PVP, Category.NEW);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        if (client.player == null && !previewMode) return;

        int gapples = 0;
        int gold = 0;
        float absorb = 0f;

        if (client.player != null) {
            absorb = client.player.getAbsorptionAmount();
            var inv = client.player.getInventory();
            for (int i = 0; i < inv.getContainerSize(); i++) {
                ItemStack st = inv.getItem(i);
                if (st.is(Items.GOLDEN_APPLE) || st.is(Items.ENCHANTED_GOLDEN_APPLE)) gapples += st.getCount();
                else if (st.is(Items.GOLD_INGOT)) gold += st.getCount();
            }
        } else if (previewMode) {
            gapples = 6;
            gold = 24;
            absorb = 4f;
        }

        int w = 112;
        int h = 42;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, Math.max(100, getHudBgAlpha())));
        RenderHelper.drawRoundedBorder(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0xFACC15, 165));

        int y = 5;
        if (trackGapples.asBool()) {
            gfx.renderItem(new ItemStack(Items.GOLDEN_APPLE), 4, y - 2);
            gfx.drawString(client.font, "Gapples: " + gapples, 24, y + 3, 0xFFFACC15, true);
            y += 16;
        }
        if (trackGold.asBool()) {
            String line = "Gold: " + gold + (showAbsorption.asBool() && absorb > 0 ? (" | +" + (int) absorb + " HP") : "");
            gfx.drawString(client.font, line, 6, y + 2, 0xFFFDE047, true);
        }

        gfx.pose().popPose();
    }
}
