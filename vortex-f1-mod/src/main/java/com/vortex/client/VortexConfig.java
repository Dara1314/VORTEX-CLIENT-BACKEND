package com.vortex.client;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.profiles.ProfileManager;
import com.vortex.client.profiles.VortexProfile;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import org.lwjgl.glfw.GLFW;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Manages persistent JSON storage inside .minecraft/config/vortex/:
 *   - config.json
 *   - hud.json
 *   - modules.json
 *   - profiles.json
 */
public final class VortexConfig {
    private static final VortexConfig INSTANCE = new VortexConfig();
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();

    private Path configDir;
    private int menuKeyCode = GLFW.GLFW_KEY_F1;
    private boolean smoothAnimations = true;
    private boolean showBackgroundBlurTint = true;
    private String modVersion = "1.0.0";

    private VortexConfig() {}

    public static VortexConfig getInstance() {
        return INSTANCE;
    }

    public Path getConfigDir() {
        if (configDir == null) {
            Path gameDir;
            try {
                gameDir = Minecraft.getInstance().gameDirectory.toPath();
            } catch (Throwable t) {
                gameDir = Path.of(".").toAbsolutePath();
            }
            configDir = gameDir.resolve("config").resolve("vortex");
        }
        return configDir;
    }

    public int getMenuKeyCode() { return menuKeyCode; }
    public void setMenuKeyCode(int keyCode) {
        if (keyCode > 0) {
            this.menuKeyCode = keyCode;
            saveGeneralConfig();
        }
    }

    public boolean isSmoothAnimations() { return smoothAnimations; }
    public void setSmoothAnimations(boolean v) {
        this.smoothAnimations = v;
        saveGeneralConfig();
    }

    public boolean isShowBackgroundBlurTint() { return showBackgroundBlurTint; }
    public void setShowBackgroundBlurTint(boolean v) {
        this.showBackgroundBlurTint = v;
        saveGeneralConfig();
    }

    public void loadAll() {
        try {
            Files.createDirectories(getConfigDir());
            loadGeneralConfig();
            loadModules();
            loadHud();
            loadProfiles();
        } catch (Throwable t) {
            VortexDebugInfo.logError("ConfigLoad", t.getMessage());
        }
    }

    public void saveAll() {
        try {
            Files.createDirectories(getConfigDir());
            saveGeneralConfig();
            saveModules();
            saveHud();
            saveProfiles();
        } catch (Throwable t) {
            VortexDebugInfo.logError("ConfigSave", t.getMessage());
        }
    }

    private void loadGeneralConfig() {
        Path file = getConfigDir().resolve("config.json");
        if (!Files.exists(file)) {
            saveGeneralConfig();
            return;
        }
        try {
            String raw = Files.readString(file, StandardCharsets.UTF_8);
            GeneralConfigData data = GSON.fromJson(raw, GeneralConfigData.class);
            if (data != null) {
                if (data.menuKeyCode > 0) this.menuKeyCode = data.menuKeyCode;
                this.smoothAnimations = data.smoothAnimations;
                this.showBackgroundBlurTint = data.showBackgroundBlurTint;
            }
        } catch (Throwable t) {
            VortexDebugInfo.logError("config.json", t.getMessage());
        }
    }

    public void saveGeneralConfig() {
        try {
            Files.createDirectories(getConfigDir());
            GeneralConfigData data = new GeneralConfigData();
            data.menuKeyCode = this.menuKeyCode;
            data.menuKeyName = KeyHandler.getKeyName(this.menuKeyCode);
            data.smoothAnimations = this.smoothAnimations;
            data.showBackgroundBlurTint = this.showBackgroundBlurTint;
            data.modVersion = this.modVersion;
            data.activeProfile = ProfileManager.getInstance().getActiveProfileName();
            Files.writeString(getConfigDir().resolve("config.json"), GSON.toJson(data), StandardCharsets.UTF_8);
        } catch (Throwable t) {
            VortexDebugInfo.logError("saveConfigJson", t.getMessage());
        }
    }

    private void loadModules() {
        Path file = getConfigDir().resolve("modules.json");
        if (!Files.exists(file)) {
            saveModules();
            return;
        }
        try {
            String raw = Files.readString(file, StandardCharsets.UTF_8);
            ModulesDiskData data = GSON.fromJson(raw, ModulesDiskData.class);
            if (data != null && data.modules != null) {
                for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
                    ModuleDiskEntry entry = data.modules.get(mod.getId());
                    if (entry != null) {
                        mod.setEnabled(entry.enabled);
                        if (entry.settings != null) {
                            for (ModuleSetting s : mod.getSettings()) {
                                if (entry.settings.containsKey(s.getId())) {
                                    try { s.setValue(entry.settings.get(s.getId())); } catch (Throwable ignored) {}
                                }
                            }
                        }
                    }
                }
            }
        } catch (Throwable t) {
            VortexDebugInfo.logError("modules.json", t.getMessage());
        }
    }

    public void saveModules() {
        try {
            Files.createDirectories(getConfigDir());
            ModulesDiskData data = new ModulesDiskData();
            for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
                ModuleDiskEntry entry = new ModuleDiskEntry();
                entry.enabled = mod.isEnabled();
                for (ModuleSetting s : mod.getSettings()) {
                    entry.settings.put(s.getId(), s.getValue());
                }
                data.modules.put(mod.getId(), entry);
            }
            Files.writeString(getConfigDir().resolve("modules.json"), GSON.toJson(data), StandardCharsets.UTF_8);
        } catch (Throwable t) {
            VortexDebugInfo.logError("saveModulesJson", t.getMessage());
        }
    }

    private void loadHud() {
        Path file = getConfigDir().resolve("hud.json");
        if (!Files.exists(file)) {
            saveHud();
            return;
        }
        try {
            String raw = Files.readString(file, StandardCharsets.UTF_8);
            HudDiskData data = GSON.fromJson(raw, HudDiskData.class);
            if (data != null && data.widgets != null) {
                for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
                    if (!mod.isHudElement()) continue;
                    VortexProfile.HudLayout hl = data.widgets.get(mod.getId());
                    if (hl != null) {
                        mod.setHudPosition(hl.x, hl.y);
                        mod.setHudScale(hl.scale);
                        mod.setHudBgAlpha(hl.bgAlpha);
                    }
                }
            }
        } catch (Throwable t) {
            VortexDebugInfo.logError("hud.json", t.getMessage());
        }
    }

    public void saveHud() {
        try {
            Files.createDirectories(getConfigDir());
            HudDiskData data = new HudDiskData();
            for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
                if (!mod.isHudElement()) continue;
                VortexProfile.HudLayout hl = new VortexProfile.HudLayout();
                hl.x = mod.getHudX();
                hl.y = mod.getHudY();
                hl.scale = mod.getHudScale();
                hl.bgAlpha = mod.getHudBgAlpha();
                data.widgets.put(mod.getId(), hl);
            }
            Files.writeString(getConfigDir().resolve("hud.json"), GSON.toJson(data), StandardCharsets.UTF_8);
        } catch (Throwable t) {
            VortexDebugInfo.logError("saveHudJson", t.getMessage());
        }
    }

    private void loadProfiles() {
        Path file = getConfigDir().resolve("profiles.json");
        if (!Files.exists(file)) {
            ProfileManager.getInstance().ensureDefaultExists();
            saveProfiles();
            return;
        }
        try {
            String raw = Files.readString(file, StandardCharsets.UTF_8);
            ProfileManager.ProfilesDiskData data = GSON.fromJson(raw, ProfileManager.ProfilesDiskData.class);
            ProfileManager.getInstance().loadFromDiskData(data);
        } catch (Throwable t) {
            VortexDebugInfo.logError("profiles.json", t.getMessage());
            ProfileManager.getInstance().ensureDefaultExists();
        }
    }

    public void saveProfiles() {
        try {
            Files.createDirectories(getConfigDir());
            Files.writeString(
                getConfigDir().resolve("profiles.json"),
                GSON.toJson(ProfileManager.getInstance().toDiskData()),
                StandardCharsets.UTF_8
            );
        } catch (Throwable t) {
            VortexDebugInfo.logError("saveProfilesJson", t.getMessage());
        }
    }

    private static class GeneralConfigData {
        int menuKeyCode = GLFW.GLFW_KEY_F1;
        String menuKeyName = "F1";
        boolean smoothAnimations = true;
        boolean showBackgroundBlurTint = true;
        String modVersion = "1.0.0";
        String activeProfile = "Default";
    }

    private static class ModulesDiskData {
        Map<String, ModuleDiskEntry> modules = new LinkedHashMap<>();
    }

    private static class ModuleDiskEntry {
        boolean enabled;
        Map<String, Object> settings = new LinkedHashMap<>();
    }

    private static class HudDiskData {
        Map<String, VortexProfile.HudLayout> widgets = new LinkedHashMap<>();
    }
}
