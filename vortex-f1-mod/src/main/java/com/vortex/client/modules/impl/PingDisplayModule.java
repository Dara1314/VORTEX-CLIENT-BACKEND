package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.PlayerInfo;

public class PingDisplayModule extends VortexModule {
    public final ModuleSetting showUnit = registerSetting(ModuleSetting.bool("showUnit", "Show ms Unit", "Append 'ms' suffix", true));
    public final ModuleSetting colorCode = registerSetting(ModuleSetting.bool("colorCode", "Latency Colors", "Green <80ms, Amber <160ms, Red >=160ms", true));
    public final ModuleSetting textColor = registerSetting(ModuleSetting.color("textColor", "Default Text Color", "Color when latency tint is disabled", 0xFFFFFFFF));

    public PingDisplayModule() {
        super("ping_display", "Ping Display", "Displays your real-time server network latency in milliseconds.", "ping", false, true, 12, 200, Category.HUD, Category.HYPIXEL, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        int ping = 0;
        boolean local = client.isLocalServer() || client.getConnection() == null;
        if (!local && client.player != null) {
            PlayerInfo info = client.getConnection().getPlayerInfo(client.player.getUUID());
            if (info != null) ping = info.getLatency();
        }
        String text = local && !previewMode ? "PING: Local" : ("PING: " + (previewMode && local ? 38 : ping) + (showUnit.asBool() ? "ms" : ""));
        int w = client.font.width(text) + 14;
        int h = 18;
        updateBounds(w, h);

        int color = textColor.asColor();
        if (colorCode.asBool()) {
            int p = previewMode && local ? 38 : ping;
            if (p < 80) color = 0xFF4ADE80;
            else if (p < 160) color = 0xFFFACC15;
            else color = 0xFFF87171;
        }

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);
        if (getHudBgAlpha() > 5) {
            RenderHelper.drawRoundedRect(gfx, 0, 0, w, h, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
        }
        gfx.drawString(client.font, text, 7, 5, color, true);
        gfx.pose().popPose();
    }
}
