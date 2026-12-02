package com.vortex.client.modules;

import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;

import java.util.*;

/**
 * Base class for all VORTEX F1 client modules.
 * Strictly client-side visual/HUD/QoL functionality — zero server tampering or combat automation.
 */
public abstract class VortexModule {
    private final String id;
    private final String name;
    private final String description;
    private final String iconKey;
    private final Set<Category> categories;

    private boolean enabled;
    private final boolean defaultEnabled;

    // Interactive HUD layout fields (persisted in hud.json)
    private final boolean hudElement;
    private float hudX;
    private float hudY;
    private final float defaultHudX;
    private final float defaultHudY;
    private float hudScale = 1.0f;
    private int hudBgAlpha = 135; // 0-255
    private int lastWidth = 80;
    private int lastHeight = 18;

    private final List<ModuleSetting> settings = new ArrayList<>();

    protected VortexModule(
        String id,
        String name,
        String description,
        String iconKey,
        boolean defaultEnabled,
        boolean hudElement,
        float defaultHudX,
        float defaultHudY,
        Category... cats
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.iconKey = iconKey;
        this.defaultEnabled = defaultEnabled;
        this.enabled = defaultEnabled;
        this.hudElement = hudElement;
        this.defaultHudX = defaultHudX;
        this.defaultHudY = defaultHudY;
        this.hudX = defaultHudX;
        this.hudY = defaultHudY;
        this.categories = new LinkedHashSet<>(Arrays.asList(cats));
        this.categories.add(Category.ALL);
    }

    protected <T extends ModuleSetting> T registerSetting(T setting) {
        this.settings.add(setting);
        return setting;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public String getIconKey() { return iconKey; }
    public Set<Category> getCategories() { return categories; }
    public boolean belongsTo(Category category) { return category == Category.ALL || categories.contains(category); }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) {
        if (this.enabled == enabled) return;
        this.enabled = enabled;
        if (enabled) onEnable(); else onDisable();
    }
    public void toggle() { setEnabled(!enabled); }

    public boolean isHudElement() { return hudElement; }
    public float getHudX() { return hudX; }
    public float getHudY() { return hudY; }
    public float getHudScale() { return hudScale; }
    public int getHudBgAlpha() { return hudBgAlpha; }
    public int getLastWidth() { return Math.max(24, Math.round(lastWidth * hudScale)); }
    public int getLastHeight() { return Math.max(14, Math.round(lastHeight * hudScale)); }

    public void setHudPosition(float x, float y) {
        this.hudX = Math.max(2, x);
        this.hudY = Math.max(2, y);
    }
    public void setHudScale(float scale) {
        this.hudScale = Math.max(0.5f, Math.min(2.5f, scale));
    }
    public void setHudBgAlpha(int alpha) {
        this.hudBgAlpha = Math.max(0, Math.min(245, alpha));
    }
    protected void updateBounds(int unscaledW, int unscaledH) {
        this.lastWidth = Math.max(20, unscaledW);
        this.lastHeight = Math.max(12, unscaledH);
    }

    public void resetHudPosition() {
        this.hudX = this.defaultHudX;
        this.hudY = this.defaultHudY;
        this.hudScale = 1.0f;
        this.hudBgAlpha = 135;
    }

    public List<ModuleSetting> getSettings() { return Collections.unmodifiableList(settings); }

    public ModuleSetting getSetting(String settingId) {
        for (ModuleSetting s : settings) {
            if (s.getId().equals(settingId)) return s;
        }
        return null;
    }

    public void resetAll() {
        this.enabled = this.defaultEnabled;
        for (ModuleSetting s : settings) s.reset();
        resetHudPosition();
    }

    public boolean isCompatible(Minecraft client) {
        return client != null;
    }

    public String getCompatibilityNote(Minecraft client) {
        return "Compatible (MC 1.21.4 Client)";
    }

    protected void onEnable() {}
    protected void onDisable() {}
    public void onTick(Minecraft client) {}

    /**
     * Renders this HUD widget at its configured position/scale.
     * Only called when enabled (or when previewMode is true inside HUD Editor).
     */
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {}
}
