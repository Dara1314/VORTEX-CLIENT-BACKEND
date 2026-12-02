package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.core.BlockPos;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.HitResult;

public class BlockIndicatorModule extends VortexModule {
    public final ModuleSetting showModNamespace = registerSetting(ModuleSetting.bool("showNamespace", "Show Block Mod ID", "Display mod source below block name", false));
    public final ModuleSetting showHarvestHint = registerSetting(ModuleSetting.bool("showHarvest", "Harvest Tool Status", "Show if held tool harvests this block cleanly", true));

    public BlockIndicatorModule() {
        super("block_indicator", "Block Indicator", "Shows live WAILA-style target block icon, name, and harvest readiness.", "block_indicator", false, true, 160, 12, Category.HUD, Category.NEW);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        BlockState state = null;
        if (client.level != null && client.hitResult != null && client.hitResult.getType() == HitResult.Type.BLOCK) {
            BlockPos pos = ((BlockHitResult) client.hitResult).getBlockPos();
            state = client.level.getBlockState(pos);
        }
        if ((state == null || state.isAir()) && previewMode) {
            state = Blocks.DIAMOND_ORE.defaultBlockState();
        }
        if (state == null || state.isAir()) return;

        ItemStack icon = new ItemStack(state.getBlock().asItem());
        String blockName = state.getBlock().getName().getString();
        boolean canHarvest = client.player == null || !state.requiresCorrectToolForDrops() || client.player.hasCorrectToolForDrops(state);
        String sub = showHarvestHint.asBool()
            ? (canHarvest ? "Harvestable" : "Wrong Tool")
            : (showModNamespace.asBool() ? "Minecraft" : "");

        int w = Math.max(96, client.font.width(blockName) + 36);
        int h = sub.isEmpty() ? 24 : 30;
        updateBounds(w, h);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, Math.max(120, getHudBgAlpha())));
        RenderHelper.drawRoundedBorder(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0xA855F7, 140));
        if (!icon.isEmpty()) gfx.renderItem(icon, 5, (h - 16) / 2);
        gfx.drawString(client.font, blockName, 26, 5, 0xFFFFFFFF, true);
        if (!sub.isEmpty()) {
            RenderHelper.drawScaledText(gfx, client.font, sub, 26, 17, 0.8f, canHarvest ? 0xFF4ADE80 : 0xFFF87171, true);
        }

        gfx.pose().popPose();
    }
}
