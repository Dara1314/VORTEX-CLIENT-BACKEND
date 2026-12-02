package com.vortex.client.modules.impl;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.util.Mth;
import org.lwjgl.glfw.GLFW;

public class ZoomModule extends VortexModule {
    public final ModuleSetting zoomKey = registerSetting(ModuleSetting.keybind("zoomKey", "Zoom Keybind", "Key used to trigger cinematic zoom", GLFW.GLFW_KEY_C));
    public final ModuleSetting zoomLevel = registerSetting(ModuleSetting.doubleSlider("zoomLevel", "Zoom Factor", "Multiplier dividing your FOV (higher = closer)", 4.0, 1.5, 10.0, 0.5));
    public final ModuleSetting smoothZoom = registerSetting(ModuleSetting.bool("smoothZoom", "Smooth Animation", "Smoothly interpolate FOV transitions", true));
    public final ModuleSetting toggleMode = registerSetting(ModuleSetting.bool("toggleMode", "Toggle Mode", "Press once to toggle instead of holding", false));
    public final ModuleSetting scrollAdjust = registerSetting(ModuleSetting.bool("scrollAdjust", "Scroll Zoom Adjust", "Use mouse wheel while zooming to adjust magnification", true));

    private boolean zooming = false;
    private double scrollOffset = 0.0;
    private double currentMultiplier = 1.0;

    public ZoomModule() {
        super("zoom", "Zoom", "Smooth OptiFine-style optical zoom with scroll-wheel control.", "zoom", true, false, 12, 12, Category.HUD, Category.PVP, Category.NEW);
    }

    public int getZoomKeyCode() {
        return zoomKey.asInt();
    }

    public boolean isToggleMode() {
        return toggleMode.asBool();
    }

    public boolean isZooming() {
        return isEnabled() && zooming;
    }

    public void setZooming(boolean zooming) {
        this.zooming = zooming;
        if (!zooming) scrollOffset = 0.0;
    }

    public void adjustScroll(double deltaY) {
        if (!scrollAdjust.asBool() || !isZooming()) return;
        scrollOffset = Mth.clamp(scrollOffset + deltaY * 0.5, -2.0, 6.0);
    }

    public double computeFovMultiplier() {
        double target = isZooming() ? (1.0 / Math.max(1.2, zoomLevel.asDouble() + scrollOffset)) : 1.0;
        if (smoothZoom.asBool()) {
            currentMultiplier += (target - currentMultiplier) * 0.28;
            if (Math.abs(target - currentMultiplier) < 0.002) currentMultiplier = target;
            return currentMultiplier;
        }
        currentMultiplier = target;
        return target;
    }

    @Override
    protected void onDisable() {
        zooming = false;
        scrollOffset = 0.0;
        currentMultiplier = 1.0;
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {}
}
