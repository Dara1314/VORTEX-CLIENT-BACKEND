package com.vortex.client.modules.impl;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

public class BossBarModule extends VortexModule {
    public final ModuleSetting hideBossBar = registerSetting(ModuleSetting.bool("hideBossBar", "Hide Vanilla Boss Bar", "Hide vanilla top boss health overlay", false));

    public BossBarModule() {
        super("boss_bar", "Boss Bar", "Controls vanilla server/entity Boss Bar visibility on your screen.", "boss_bar", false, false, 0, 0, Category.HUD, Category.HYPIXEL);
    }

    public boolean shouldHideVanillaBossBar() {
        return isEnabled() && hideBossBar.asBool();
    }
}
