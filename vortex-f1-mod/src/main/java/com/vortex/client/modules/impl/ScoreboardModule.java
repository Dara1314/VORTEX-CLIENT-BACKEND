package com.vortex.client.modules.impl;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

public class ScoreboardModule extends VortexModule {
    public final ModuleSetting hideScoreNumbers = registerSetting(ModuleSetting.bool("hideNumbers", "Hide Red Numbers", "Suppress right-hand numeric score column", true));
    public final ModuleSetting hideScoreboard = registerSetting(ModuleSetting.bool("hideScoreboard", "Hide Scoreboard", "Completely hide sidebar scoreboard", false));

    public ScoreboardModule() {
        super("scoreboard", "Scoreboard", "Cleans up server sidebars (hide red numbers or toggle visibility).", "scoreboard", true, false, 0, 0, Category.HUD, Category.HYPIXEL);
    }

    public boolean shouldHideScoreboard() {
        return isEnabled() && hideScoreboard.asBool();
    }

    public boolean shouldHideNumbers() {
        return isEnabled() && hideScoreNumbers.asBool();
    }
}
