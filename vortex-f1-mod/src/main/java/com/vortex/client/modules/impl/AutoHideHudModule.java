package com.vortex.client.modules.impl;

import com.vortex.client.KeyHandler;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

public class AutoHideHudModule extends VortexModule {
    public final ModuleSetting idleSeconds = registerSetting(ModuleSetting.intSlider("idleSeconds", "Idle Timeout (sec)", "Seconds before HUD fades when idle", 8, 2, 60));
    public final ModuleSetting fadeAlpha = registerSetting(ModuleSetting.doubleSlider("idleOpacity", "Faded Opacity", "Opacity multiplier while hidden (0 = invisible)", 0.15, 0.0, 0.8, 0.05));

    public AutoHideHudModule() {
        super("auto_hide_hud", "Auto Hide HUD", "Automatically fades VORTEX HUD widgets during inactivity.", "auto_hide", false, false, 0, 0, Category.HUD, Category.NEW);
    }

    public boolean shouldDimHud() {
        if (!isEnabled()) return false;
        long thresholdMs = idleSeconds.asInt() * 1000L;
        return KeyHandler.getMillisSinceActivity() >= thresholdMs;
    }

    public float getEffectiveOpacityMultiplier() {
        if (!shouldDimHud()) return 1.0f;
        return fadeAlpha.asFloat();
    }
}
