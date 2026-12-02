package com.vortex.client.modules.impl;

import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;

import java.util.ArrayList;
import java.util.List;

public class PotionEffectsModule extends VortexModule {
    public final ModuleSetting showTimer = registerSetting(ModuleSetting.bool("showTimer", "Show Countdown", "Display remaining effect timer (mm:ss)", true));
    public final ModuleSetting compactMode = registerSetting(ModuleSetting.bool("compact", "Compact Layout", "Minimal row height", false));

    public PotionEffectsModule() {
        super("potion_effects", "Potion Effects", "Clean active potion status list with Roman numerals and countdown timers.", "potion", true, true, 12, 230, Category.HUD, Category.HYPIXEL, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        if (client.player == null && !previewMode) return;

        List<MobEffectInstance> effects = new ArrayList<>();
        if (client.player != null) {
            effects.addAll(client.player.getActiveEffects());
        }
        if (effects.isEmpty() && previewMode) {
            effects.add(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 3600, 1));
            effects.add(new MobEffectInstance(MobEffects.DAMAGE_BOOST, 2400, 0));
        }
        if (effects.isEmpty()) return;

        int rowH = compactMode.asBool() ? 16 : 20;
        int maxW = 110;
        int totalH = effects.size() * rowH + 6;
        updateBounds(maxW, totalH);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        if (getHudBgAlpha() > 5) {
            RenderHelper.drawRoundedRect(gfx, 0, 0, maxW, totalH, 4, RenderHelper.withAlpha(0x0E0C16, getHudBgAlpha()));
        }

        for (int i = 0; i < effects.size(); i++) {
            MobEffectInstance eff = effects.get(i);
            int ry = 3 + i * rowH;
            int effColor = 0xFF000000 | eff.getEffect().value().getColor();
            RenderHelper.drawRoundedRect(gfx, 5, ry + 3, 6, rowH - 6, 2, effColor);

            String name = eff.getEffect().value().getDisplayName().getString();
            if (eff.getAmplifier() > 0) {
                name += " " + toRoman(eff.getAmplifier() + 1);
            }
            if (name.length() > 14) name = name.substring(0, 14);
            gfx.drawString(client.font, name, 15, ry + (compactMode.asBool() ? 3 : 2), 0xFFFFFFFF, true);

            if (showTimer.asBool()) {
                int secs = Math.max(0, eff.getDuration() / 20);
                String t = eff.isInfiniteDuration() ? "INF" : String.format("%d:%02d", secs / 60, secs % 60);
                int tw = client.font.width(t);
                RenderHelper.drawScaledText(gfx, client.font, t, maxW - tw * 0.8f - 5, ry + (compactMode.asBool() ? 4 : 9), 0.8f, 0xFF94A3B8, true);
            }
        }

        gfx.pose().popPose();
    }

    private static String toRoman(int level) {
        return switch (level) {
            case 2 -> "II";
            case 3 -> "III";
            case 4 -> "IV";
            case 5 -> "V";
            default -> String.valueOf(level);
        };
    }
}
