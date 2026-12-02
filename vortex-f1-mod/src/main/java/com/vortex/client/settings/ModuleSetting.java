package com.vortex.client.settings;

import java.util.Arrays;
import java.util.List;

/**
 * Strongly typed setting entry for any VORTEX F1 module.
 * Supports Boolean, Int, Double, ARGB Color, Choice enum, String, and GLFW Keybind.
 */
public class ModuleSetting {
    private final String id;
    private final String name;
    private final String description;
    private final SettingType type;

    private final Object defaultValue;
    private Object value;

    private final double min;
    private final double max;
    private final double step;
    private final List<String> choices;

    private ModuleSetting(
        String id,
        String name,
        String description,
        SettingType type,
        Object defaultValue,
        double min,
        double max,
        double step,
        List<String> choices
    ) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.type = type;
        this.defaultValue = defaultValue;
        this.value = defaultValue;
        this.min = min;
        this.max = max;
        this.step = step;
        this.choices = choices;
    }

    public static ModuleSetting bool(String id, String name, String desc, boolean def) {
        return new ModuleSetting(id, name, desc, SettingType.BOOLEAN, def, 0, 1, 1, null);
    }

    public static ModuleSetting intSlider(String id, String name, String desc, int def, int min, int max) {
        return new ModuleSetting(id, name, desc, SettingType.INT, def, min, max, 1, null);
    }

    public static ModuleSetting doubleSlider(String id, String name, String desc, double def, double min, double max, double step) {
        return new ModuleSetting(id, name, desc, SettingType.DOUBLE, def, min, max, step, null);
    }

    public static ModuleSetting color(String id, String name, String desc, int argb) {
        return new ModuleSetting(id, name, desc, SettingType.COLOR, argb, 0, 0xFFFFFFFFL, 1, null);
    }

    public static ModuleSetting choice(String id, String name, String desc, String def, String... options) {
        return new ModuleSetting(id, name, desc, SettingType.CHOICE, def, 0, 0, 1, Arrays.asList(options));
    }

    public static ModuleSetting text(String id, String name, String desc, String def) {
        return new ModuleSetting(id, name, desc, SettingType.STRING, def, 0, 0, 1, null);
    }

    public static ModuleSetting keybind(String id, String name, String desc, int glfwKey) {
        return new ModuleSetting(id, name, desc, SettingType.KEYBIND, glfwKey, 0, 512, 1, null);
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public SettingType getType() { return type; }
    public Object getDefaultValue() { return defaultValue; }
    public Object getValue() { return value; }
    public double getMin() { return min; }
    public double getMax() { return max; }
    public double getStep() { return step; }
    public List<String> getChoices() { return choices; }

    public boolean asBool() {
        if (value instanceof Boolean b) return b;
        return Boolean.parseBoolean(String.valueOf(value));
    }

    public int asInt() {
        if (value instanceof Number n) return n.intValue();
        try { return (int) Math.round(Double.parseDouble(String.valueOf(value))); } catch (Exception e) { return ((Number) defaultValue).intValue(); }
    }

    public double asDouble() {
        if (value instanceof Number n) return n.doubleValue();
        try { return Double.parseDouble(String.valueOf(value)); } catch (Exception e) { return ((Number) defaultValue).doubleValue(); }
    }

    public float asFloat() {
        return (float) asDouble();
    }

    public int asColor() {
        if (value instanceof Number n) return n.intValue();
        try {
            String s = String.valueOf(value).replace("#", "");
            return (int) Long.parseLong(s, 16);
        } catch (Exception e) {
            return ((Number) defaultValue).intValue();
        }
    }

    public String asString() {
        return String.valueOf(value);
    }

    public void setValue(Object next) {
        if (next == null) {
            reset();
            return;
        }
        switch (type) {
            case BOOLEAN -> this.value = (next instanceof Boolean b) ? b : Boolean.parseBoolean(String.valueOf(next));
            case INT, KEYBIND -> {
                int v = (next instanceof Number n) ? n.intValue() : (int) Math.round(Double.parseDouble(String.valueOf(next)));
                this.value = (int) Math.max(min, Math.min(max, v));
            }
            case DOUBLE -> {
                double v = (next instanceof Number n) ? n.doubleValue() : Double.parseDouble(String.valueOf(next));
                this.value = Math.max(min, Math.min(max, Math.round(v * 1000.0) / 1000.0));
            }
            case COLOR -> this.value = (next instanceof Number n) ? n.intValue() : asColorFromObj(next);
            case CHOICE -> {
                String s = String.valueOf(next);
                this.value = (choices != null && choices.contains(s)) ? s : defaultValue;
            }
            case STRING -> this.value = String.valueOf(next);
        }
    }

    private int asColorFromObj(Object obj) {
        try {
            String s = String.valueOf(obj).replace("#", "");
            long parsed = Long.parseLong(s, 16);
            if (s.length() <= 6) parsed |= 0xFF000000L;
            return (int) parsed;
        } catch (Exception e) {
            return ((Number) defaultValue).intValue();
        }
    }

    public void cycleChoice() {
        if (type != SettingType.CHOICE || choices == null || choices.isEmpty()) return;
        int idx = choices.indexOf(asString());
        this.value = choices.get((idx + 1) % choices.size());
    }

    public void reset() {
        this.value = this.defaultValue;
    }
}
