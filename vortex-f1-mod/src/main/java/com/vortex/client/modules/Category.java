package com.vortex.client.modules;

public enum Category {
    ALL("All"),
    NEW("New"),
    HUD("HUD"),
    HYPIXEL("Hypixel"),
    PVP("PvP"),
    SETTINGS("Settings"),
    PROFILES("Profiles");

    private final String label;

    Category(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
