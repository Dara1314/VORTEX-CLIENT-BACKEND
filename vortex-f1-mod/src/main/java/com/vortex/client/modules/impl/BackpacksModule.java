package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.core.component.DataComponents;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.BundleContents;
import net.minecraft.world.item.component.ItemContainerContents;

import java.util.ArrayList;
import java.util.List;

public class BackpacksModule extends VortexModule {
    public final ModuleSetting maxSlots = registerSetting(ModuleSetting.intSlider("maxSlots", "Max Slots Shown", "Number of Shulker/Bundle items previewed", 9, 3, 27));

    public BackpacksModule() {
        super("backpacks", "Backpacks", "Peeks contents of a held Shulker Box or Bundle safely on HUD.", "backpacks", false, true, 160, 50, Category.HUD, Category.NEW);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        List<ItemStack> contents = new ArrayList<>();
        String title = "Shulker / Bundle Peek";

        if (client.player != null) {
            ItemStack hand = client.player.getMainHandItem();
            if (hand.isEmpty() || (!hand.has(DataComponents.CONTAINER) && !hand.has(DataComponents.BUNDLE_CONTENTS))) {
                hand = client.player.getOffhandItem();
            }
            if (!hand.isEmpty()) {
                ItemContainerContents cc = hand.get(DataComponents.CONTAINER);
                if (cc != null) {
                    cc.nonEmptyItems().forEach(contents::add);
                    title = hand.getHoverName().getString();
                } else {
                    BundleContents bc = hand.get(DataComponents.BUNDLE_CONTENTS);
                    if (bc != null) {
                        bc.items().forEach(contents::add);
                        title = hand.getHoverName().getString();
                    }
                }
            }
        }

        if (contents.isEmpty() && previewMode) {
            contents.add(new ItemStack(Items.GOLDEN_APPLE, 8));
            contents.add(new ItemStack(Items.ENDER_PEARL, 16));
            contents.add(new ItemStack(Items.DIAMOND_PICKAXE));
        }
        if (contents.isEmpty()) return;

        int limit = Math.min(maxSlots.asInt(), contents.size());
        int cols = Math.min(9, limit);
        int rows = (int) Math.ceil(limit / 9.0);
        int w = Math.max(cols * 18 + 10, client.font.width(title) + 14);
        int h = 18 + rows * 18;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, Math.max(145, getHudBgAlpha())));
        RenderHelper.drawRoundedBorder(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0xEC4899, 150));
        gfx.drawString(client.font, title, 6, 4, 0xFFF8FAFC, true);

        for (int i = 0; i < limit; i++) {
            int col = i % 9;
            int row = i / 9;
            int ix = 5 + col * 18;
            int iy = 15 + row * 18;
            ItemStack st = contents.get(i);
            gfx.renderItem(st, ix, iy);
            gfx.renderItemDecorations(client.font, st, ix, iy);
        }

        gfx.pose().popPose();
    }
}
