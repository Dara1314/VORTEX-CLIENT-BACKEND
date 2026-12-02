package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

import java.util.ArrayList;
import java.util.List;

public class ArmorStatusModule extends VortexModule {
    public final ModuleSetting layout = registerSetting(ModuleSetting.choice("layout", "Orientation", "Horizontal or Vertical armor layout", "Horizontal", "Horizontal", "Vertical"));
    public final ModuleSetting durabilityMode = registerSetting(ModuleSetting.choice("durability", "Durability Display", "Value, Percentage, Bar, or Off", "Percentage", "Value", "Percentage", "Bar", "Off"));
    public final ModuleSetting spacing = registerSetting(ModuleSetting.intSlider("spacing", "Slot Spacing", "Gap between armor pieces in pixels", 4, 0, 14));
    public final ModuleSetting showMainhand = registerSetting(ModuleSetting.bool("showMainhand", "Include Held Item", "Show held tool/sword durability alongside armor", true));

    public ArmorStatusModule() {
        super("armor_status", "Armor Status", "Displays equipped armor pieces, held tool icons, and live durability.", "armor_status", true, true, 12, 410, Category.HUD, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        if (client.player == null && !previewMode) return;

        List<ItemStack> stacks = new ArrayList<>();
        if (client.player != null) {
            EquipmentSlot[] slots = { EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET };
            for (EquipmentSlot s : slots) {
                ItemStack st = client.player.getItemBySlot(s);
                if (!st.isEmpty()) stacks.add(st);
            }
            if (showMainhand.asBool() && !client.player.getMainHandItem().isEmpty() && client.player.getMainHandItem().isDamageableItem()) {
                stacks.add(client.player.getMainHandItem());
            }
        }
        if (stacks.isEmpty() && previewMode) {
            stacks.add(new ItemStack(Items.NETHERITE_HELMET));
            stacks.add(new ItemStack(Items.NETHERITE_CHESTPLATE));
            stacks.add(new ItemStack(Items.NETHERITE_LEGGINGS));
            stacks.add(new ItemStack(Items.NETHERITE_BOOTS));
        }
        if (stacks.isEmpty()) return;

        boolean horiz = "Horizontal".equals(layout.asString());
        int sp = spacing.asInt();
        int step = 20 + sp;
        int w = horiz ? (stacks.size() * step + 6) : 64;
        int h = horiz ? 28 : (stacks.size() * step + 6);
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        if (getHudBgAlpha() > 5) {
            RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
        }

        String mode = durabilityMode.asString();
        for (int i = 0; i < stacks.size(); i++) {
            ItemStack st = stacks.get(i);
            int ix = horiz ? (4 + i * step) : 4;
            int iy = horiz ? 4 : (4 + i * step);
            gfx.renderItem(st, ix, iy);

            if (st.isDamageableItem() && !"Off".equals(mode)) {
                int max = st.getMaxDamage();
                int rem = Math.max(0, max - st.getDamageValue());
                float pct = max > 0 ? (float) rem / max : 1f;
                int col = pct > 0.5f ? 0xFF4ADE80 : (pct > 0.25f ? 0xFFFACC15 : 0xFFF87171);

                if ("Bar".equals(mode)) {
                    gfx.fill(ix + 1, iy + 17, ix + 15, iy + 19, 0xAA000000);
                    int fillW = Math.max(1, Math.round(14 * pct));
                    gfx.fill(ix + 1, iy + 17, ix + 1 + fillW, iy + 19, col);
                } else {
                    String txt = "Value".equals(mode) ? String.valueOf(rem) : (Math.round(pct * 100) + "%");
                    if (horiz) {
                        RenderHelper.drawScaledText(gfx, client.font, txt, ix + 1, iy + 17, 0.72f, col, true);
                    } else {
                        gfx.drawString(client.font, txt, ix + 20, iy + 5, col, true);
                    }
                }
            }
        }

        gfx.pose().popPose();
    }
}
