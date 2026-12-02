package com.vortex.client.modules.impl;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

public class AnimationsModule extends VortexModule {
    public final ModuleSetting classicSwing = registerSetting(ModuleSetting.bool("classicSwing", "1.7 Visual Swing", "Smooth classic first-person item swing & equip transitions", true));
    public final ModuleSetting swingSpeed = registerSetting(ModuleSetting.doubleSlider("swingSpeed", "Item Swing Scale", "First-person swing amplitude multiplier", 1.0, 0.3, 1.5, 0.1));
    public final ModuleSetting reduceEquipDip = registerSetting(ModuleSetting.bool("reduceEquip", "Reduced Equip Dip", "Keep held item steady during hotbar item updates", true));

    public AnimationsModule() {
        super("animations", "Animations", "Refines visual first-person swing and item transition animations.", "animations", true, false, 0, 0, Category.HUD, Category.PVP);
    }

    public boolean isClassicVisualEnabled() {
        return isEnabled() && classicSwing.asBool();
    }

    public boolean shouldReduceEquipDip() {
        return isEnabled() && reduceEquipDip.asBool();
    }

    public float getSwingAmplitude() {
        return isEnabled() ? swingSpeed.asFloat() : 1.0f;
    }
}
