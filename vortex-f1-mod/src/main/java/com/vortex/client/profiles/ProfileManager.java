package com.vortex.client.profiles;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.vortex.client.ModuleManager;
import com.vortex.client.VortexConfig;
import com.vortex.client.VortexDebugInfo;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;

import java.time.Instant;
import java.util.*;

/**
 * Manages user module & HUD profiles (create, rename, delete, save, import/export JSON, default restore).
 */
public final class ProfileManager {
    private static final ProfileManager INSTANCE = new ProfileManager();
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();

    private String activeProfileName = "Default";
    private String defaultProfileName = "Default";
    private final Map<String, VortexProfile> profiles = new LinkedHashMap<>();

    private ProfileManager() {}

    public static ProfileManager getInstance() {
        return INSTANCE;
    }

    public String getActiveProfileName() { return activeProfileName; }
    public String getDefaultProfileName() { return defaultProfileName; }
    public Collection<VortexProfile> getProfiles() { return profiles.values(); }
    public List<String> getProfileNames() { return new ArrayList<>(profiles.keySet()); }

    public VortexProfile captureCurrentState(String name) {
        VortexProfile p = new VortexProfile();
        p.name = name;
        p.updatedAt = Instant.now().toString();
        for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
            p.moduleStates.put(mod.getId(), mod.isEnabled());
            Map<String, Object> settingMap = new LinkedHashMap<>();
            for (ModuleSetting s : mod.getSettings()) {
                settingMap.put(s.getId(), s.getValue());
            }
            p.moduleSettings.put(mod.getId(), settingMap);
            if (mod.isHudElement()) {
                VortexProfile.HudLayout hl = new VortexProfile.HudLayout();
                hl.x = mod.getHudX();
                hl.y = mod.getHudY();
                hl.scale = mod.getHudScale();
                hl.bgAlpha = mod.getHudBgAlpha();
                p.hudLayouts.put(mod.getId(), hl);
            }
        }
        return p;
    }

    public void applyProfile(String name) {
        VortexProfile p = profiles.get(name);
        if (p == null) return;
        this.activeProfileName = name;
        for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
            Boolean en = p.moduleStates.get(mod.getId());
            if (en != null) mod.setEnabled(en);

            Map<String, Object> sMap = p.moduleSettings.get(mod.getId());
            if (sMap != null) {
                for (ModuleSetting s : mod.getSettings()) {
                    if (sMap.containsKey(s.getId())) {
                        try { s.setValue(sMap.get(s.getId())); } catch (Throwable ignored) {}
                    }
                }
            }

            VortexProfile.HudLayout hl = p.hudLayouts.get(mod.getId());
            if (hl != null && mod.isHudElement()) {
                mod.setHudPosition(hl.x, hl.y);
                mod.setHudScale(hl.scale);
                mod.setHudBgAlpha(hl.bgAlpha);
            }
        }
        VortexConfig.getInstance().saveAll();
    }

    public void createProfile(String name) {
        String clean = name == null ? "" : name.trim();
        if (clean.isEmpty()) return;
        profiles.put(clean, captureCurrentState(clean));
        activeProfileName = clean;
        VortexConfig.getInstance().saveProfiles();
    }

    public void saveActiveProfile() {
        if (activeProfileName == null || activeProfileName.isEmpty()) activeProfileName = "Default";
        profiles.put(activeProfileName, captureCurrentState(activeProfileName));
        VortexConfig.getInstance().saveProfiles();
    }

    public boolean renameProfile(String oldName, String newName) {
        String clean = newName == null ? "" : newName.trim();
        if (clean.isEmpty() || !profiles.containsKey(oldName) || profiles.containsKey(clean)) return false;
        VortexProfile prof = profiles.remove(oldName);
        prof.name = clean;
        prof.updatedAt = Instant.now().toString();
        profiles.put(clean, prof);
        if (oldName.equals(activeProfileName)) activeProfileName = clean;
        if (oldName.equals(defaultProfileName)) defaultProfileName = clean;
        VortexConfig.getInstance().saveProfiles();
        return true;
    }

    public boolean deleteProfile(String name) {
        if (profiles.size() <= 1 || !profiles.containsKey(name)) return false;
        profiles.remove(name);
        if (name.equals(defaultProfileName)) {
            defaultProfileName = profiles.keySet().iterator().next();
        }
        if (name.equals(activeProfileName)) {
            activeProfileName = defaultProfileName;
            applyProfile(activeProfileName);
        } else {
            VortexConfig.getInstance().saveProfiles();
        }
        return true;
    }

    public void setDefaultProfile(String name) {
        if (profiles.containsKey(name)) {
            defaultProfileName = name;
            VortexConfig.getInstance().saveProfiles();
        }
    }

    public String exportActiveProfileJson() {
        saveActiveProfile();
        return GSON.toJson(profiles.get(activeProfileName));
    }

    public boolean importProfileJson(String rawJson, String fallbackName) {
        try {
            VortexProfile parsed = GSON.fromJson(rawJson, VortexProfile.class);
            if (parsed == null) return false;
            String name = (parsed.name == null || parsed.name.isBlank()) ? fallbackName : parsed.name.trim();
            parsed.name = name;
            profiles.put(name, parsed);
            applyProfile(name);
            return true;
        } catch (Throwable t) {
            VortexDebugInfo.logError("ProfileImport", t.getMessage());
            return false;
        }
    }

    public void ensureDefaultExists() {
        if (profiles.isEmpty()) {
            profiles.put("Default", captureCurrentState("Default"));
            activeProfileName = "Default";
            defaultProfileName = "Default";
        }
    }

    public ProfilesDiskData toDiskData() {
        ProfilesDiskData data = new ProfilesDiskData();
        data.activeProfile = activeProfileName;
        data.defaultProfile = defaultProfileName;
        data.profiles = profiles;
        return data;
    }

    public void loadFromDiskData(ProfilesDiskData data) {
        profiles.clear();
        if (data != null && data.profiles != null) {
            profiles.putAll(data.profiles);
            if (data.defaultProfile != null && profiles.containsKey(data.defaultProfile)) {
                defaultProfileName = data.defaultProfile;
            }
            if (data.activeProfile != null && profiles.containsKey(data.activeProfile)) {
                activeProfileName = data.activeProfile;
            }
        }
        ensureDefaultExists();
    }

    public static class ProfilesDiskData {
        public String activeProfile = "Default";
        public String defaultProfile = "Default";
        public Map<String, VortexProfile> profiles = new LinkedHashMap<>();
    }
}
