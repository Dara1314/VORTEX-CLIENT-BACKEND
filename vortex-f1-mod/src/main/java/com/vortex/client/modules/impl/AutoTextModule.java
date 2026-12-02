package com.vortex.client.modules.impl;

import com.vortex.client.VortexDebugInfo;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;

public class AutoTextModule extends VortexModule {
    public final ModuleSetting autoGg = registerSetting(ModuleSetting.bool("autoGg", "Hypixel Auto-GG", "Politely send GG once when a match summary is detected", true));
    public final ModuleSetting ggMessage = registerSetting(ModuleSetting.text("ggMessage", "GG Phrase", "Chat message sent on game finish", "gg"));
    public final ModuleSetting cooldownSec = registerSetting(ModuleSetting.intSlider("cooldown", "Cooldown (sec)", "Minimum seconds between automatic messages", 10, 5, 60));

    private long lastSentMs = 0L;

    public AutoTextModule() {
        super("auto_text", "Auto Text", "Legitimate client-side Auto-GG phrase helper on match conclusion.", "auto_text", false, false, 0, 0, Category.HYPIXEL, Category.NEW);
    }

    public void onChatMessage(Minecraft client, String plainText) {
        if (!isEnabled() || !autoGg.asBool() || client.player == null || client.getConnection() == null) return;
        String lower = plainText.toLowerCase();
        boolean matchEnd = lower.contains("1st killer")
            || lower.contains("reward summary")
            || lower.contains("winner -")
            || lower.contains("victory!")
            || lower.contains("game over!");
        if (!matchEnd) return;

        long now = System.currentTimeMillis();
        if (now - lastSentMs < cooldownSec.asInt() * 1000L) return;

        String msg = ggMessage.asString().trim();
        if (msg.isEmpty() || msg.startsWith("/")) return; // Security: never issue server commands automatically
        lastSentMs = now;

        try {
            client.execute(() -> {
                if (client.player != null && client.getConnection() != null) {
                    client.getConnection().sendChat(msg);
                }
            });
        } catch (Throwable t) {
            VortexDebugInfo.logError("AutoText", t.getMessage());
        }
    }
}
