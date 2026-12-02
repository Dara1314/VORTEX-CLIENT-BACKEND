package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;

public class CoordinatesModule extends VortexModule {
    public final ModuleSetting format = registerSetting(ModuleSetting.choice("format", "Layout Format", "Stacked multi-line or compact single-line", "Stacked", "Stacked", "Compact"));
    public final ModuleSetting showDirection = registerSetting(ModuleSetting.bool("showDirection", "Show Facing Direction", "Display cardinal facing (N/S/E/W)", true));
    public final ModuleSetting showBiome = registerSetting(ModuleSetting.bool("showBiome", "Show Biome Name", "Display current world biome", true));
    public final ModuleSetting decimals = registerSetting(ModuleSetting.bool("decimals", "Show Decimals", "Include .0 decimal precision", false));
    public final ModuleSetting textColor = registerSetting(ModuleSetting.color("textColor", "Text Color", "Coordinates display color", 0xFFF8FAFC));
    public final ModuleSetting showBackground = registerSetting(ModuleSetting.bool("showBg", "Show Background", "Draw rounded translucent backdrop", true));

    public CoordinatesModule() {
        super("coordinates", "Coordinates", "Displays live X, Y, Z position, facing direction, and biome.", "coordinates", false, true, 12, 36, Category.HUD, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        if (client.player == null && !previewMode) return;

        double px = client.player != null ? client.player.getX() : 128.0;
        double py = client.player != null ? client.player.getY() : 64.0;
        double pz = client.player != null ? client.player.getZ() : -256.0;
        String xStr = decimals.asBool() ? String.format("%.1f", px) : String.valueOf((int) Math.floor(px));
        String yStr = decimals.asBool() ? String.format("%.1f", py) : String.valueOf((int) Math.floor(py));
        String zStr = decimals.asBool() ? String.format("%.1f", pz) : String.valueOf((int) Math.floor(pz));

        String dirStr = "NORTH";
        if (client.player != null) {
            Direction d = client.player.getDirection();
            dirStr = d.getName().toUpperCase();
        }

        String biomeStr = "Plains";
        if (client.player != null && client.level != null) {
            try {
                BlockPos bp = client.player.blockPosition();
                var key = client.level.getBiome(bp).unwrapKey();
                if (key.isPresent()) {
                    String path = key.get().location().getPath().replace('_', ' ');
                    biomeStr = Character.toUpperCase(path.charAt(0)) + path.substring(1);
                }
            } catch (Throwable ignored) {}
        }

        boolean stacked = "Stacked".equals(format.asString());
        int w;
        int h;
        if (stacked) {
            String l1 = "X: " + xStr + "  Y: " + yStr + "  Z: " + zStr;
            String l2 = (showDirection.asBool() ? "Facing: " + dirStr : "") + (showBiome.asBool() ? (showDirection.asBool() ? " | " : "") + biomeStr : "");
            w = Math.max(client.font.width(l1), client.font.width(l2)) + 16;
            h = l2.isEmpty() ? 20 : 31;
            updateBounds(w, h);

            gfx.pose().pushPose();
            gfx.pose().translate(getHudX(), getHudY(), 0);
            gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);
            if (showBackground.asBool() && getHudBgAlpha() > 5) {
                RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
            }
            gfx.drawString(client.font, l1, 8, 5, textColor.asColor(), true);
            if (!l2.isEmpty()) {
                gfx.drawString(client.font, l2, 8, 17, 0xFF94A3B8, true);
            }
            gfx.pose().popPose();
        } else {
            String line = "XYZ: " + xStr + ", " + yStr + ", " + zStr + (showDirection.asBool() ? " [" + dirStr.charAt(0) + "]" : "");
            w = client.font.width(line) + 14;
            h = 18;
            updateBounds(w, h);

            gfx.pose().pushPose();
            gfx.pose().translate(getHudX(), getHudY(), 0);
            gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);
            if (showBackground.asBool() && getHudBgAlpha() > 5) {
                RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
            }
            gfx.drawString(client.font, line, 7, 5, textColor.asColor(), true);
            gfx.pose().popPose();
        }
    }
}
