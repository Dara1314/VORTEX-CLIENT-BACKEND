package com.vortex.client.profiles;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Serializable module & HUD configuration snapshot for VORTEX Profiles.
 */
public class VortexProfile {
    public String name;
    public String updatedAt;
    public Map<String, Boolean> moduleStates = new LinkedHashMap<>();
    public Map<String, Map<String, Object>> moduleSettings = new LinkedHashMap<>();
    public Map<String, HudLayout> hudLayouts = new LinkedHashMap<>();

    public static class HudLayout {
        public float x;
        public float y;
        public float scale = 1.0f;
        public int bgAlpha = 135;
    }
}
