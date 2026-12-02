package com.vortex.client.modules.impl;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

public class CameraModule extends VortexModule {
    public final ModuleSetting hurtCamIntensity = registerSetting(ModuleSetting.doubleSlider("hurtCam", "Hurt Cam Shake", "Scales screen shake when taking damage (0 = off)", 1.0, 0.0, 1.5, 0.1));
    public final ModuleSetting dynamicFov = registerSetting(ModuleSetting.bool("dynamicFov", "Dynamic Sprint FOV", "Allow sprinting/potion speed FOV shifts", true));
    public final ModuleSetting cleanF5 = registerSetting(ModuleSetting.bool("cleanF5", "Skip Front-Face F5", "Skip reverse third-person view when cycling F5", false));

    public CameraModule() {
        super("camera", "Camera", "Customizes hurt camera shake, dynamic FOV scaling, and F5 camera cycling.", "camera", true, false, 0, 0, Category.HUD, Category.PVP);
    }

    public float getHurtTiltMultiplier() {
        return isEnabled() ? hurtCamIntensity.asFloat() : 1.0f;
    }

    public boolean allowDynamicFov() {
        return !isEnabled() || dynamicFov.asBool();
    }
}
