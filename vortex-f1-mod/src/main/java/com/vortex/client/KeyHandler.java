package com.vortex.client;

import com.vortex.client.modules.VortexModule;
import com.vortex.client.modules.impl.ZoomModule;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.Screen;
import org.lwjgl.glfw.GLFW;

/**
 * Centralized keyboard and click handling for the F1 VORTEX Mod Menu and keybound modules.
 */
public final class KeyHandler {
    private static long[] leftClicks = new long[256];
    private static long[] rightClicks = new long[256];
    private static int leftPtr = 0;
    private static int rightPtr = 0;
    private static long lastUserActivityMs = System.currentTimeMillis();

    private KeyHandler() {}

    public static void recordActivity() {
        lastUserActivityMs = System.currentTimeMillis();
    }

    public static long getMillisSinceActivity() {
        return System.currentTimeMillis() - lastUserActivityMs;
    }

    public static void recordLeftClick() {
        recordActivity();
        leftClicks[leftPtr] = System.currentTimeMillis();
        leftPtr = (leftPtr + 1) % leftClicks.length;
    }

    public static void recordRightClick() {
        recordActivity();
        rightClicks[rightPtr] = System.currentTimeMillis();
        rightPtr = (rightPtr + 1) % rightClicks.length;
    }

    public static int getLeftCps() {
        long cutoff = System.currentTimeMillis() - 1000L;
        int count = 0;
        for (long t : leftClicks) {
            if (t >= cutoff) count++;
        }
        return count;
    }

    public static int getRightCps() {
        long cutoff = System.currentTimeMillis() - 1000L;
        int count = 0;
        for (long t : rightClicks) {
            if (t >= cutoff) count++;
        }
        return count;
    }

    /**
     * Handles F1 (or configured menu shortcut) before Minecraft processes default HUD hide.
     * Returns true to cancel vanilla handling cleanly.
     */
    public static boolean handleKeyPress(Minecraft client, int key, int action) {
        if (action == GLFW.GLFW_PRESS) {
            recordActivity();
        }

        // Check Zoom keybind on press/release when in gameplay
        VortexModule zoomMod = ModuleManager.getInstance().getModule("zoom");
        if (zoomMod instanceof ZoomModule zoom && client.screen == null && zoomMod.isEnabled()) {
            if (key == zoom.getZoomKeyCode()) {
                if (action == GLFW.GLFW_PRESS) {
                    if (zoom.isToggleMode()) zoom.setZooming(!zoom.isZooming());
                    else zoom.setZooming(true);
                } else if (action == GLFW.GLFW_RELEASE && !zoom.isToggleMode()) {
                    zoom.setZooming(false);
                }
            }
        }

        if (action != GLFW.GLFW_PRESS) return false;

        int menuKey = VortexConfig.getInstance().getMenuKeyCode();
        if (key == menuKey) {
            Screen cur = client.screen;
            if (cur == null && client.player != null) {
                client.execute(() -> {
                    if (client.screen == null) {
                        client.setScreen(new VortexMenuScreen());
                    }
                });
                return true; // Prevents vanilla F1 options.hideGui toggle!
            } else if (cur instanceof VortexMenuScreen
                    || cur instanceof ModuleSettingsScreen
                    || cur instanceof HudEditorScreen) {
                // Close menu cleanly with F1 again without triggering vanilla HUD hide
                if (!(cur instanceof ModuleSettingsScreen mss && mss.isWaitingForKey())) {
                    client.execute(() -> client.setScreen(null));
                    return true;
                }
            }
        }

        return false;
    }

    public static String getKeyName(int glfwKey) {
        if (glfwKey == GLFW.GLFW_KEY_UNKNOWN || glfwKey <= 0) return "NONE";
        if (glfwKey >= GLFW.GLFW_KEY_F1 && glfwKey <= GLFW.GLFW_KEY_F25) {
            return "F" + (glfwKey - GLFW.GLFW_KEY_F1 + 1);
        }
        return switch (glfwKey) {
            case GLFW.GLFW_KEY_RIGHT_SHIFT -> "RSHIFT";
            case GLFW.GLFW_KEY_LEFT_SHIFT -> "LSHIFT";
            case GLFW.GLFW_KEY_RIGHT_CONTROL -> "RCTRL";
            case GLFW.GLFW_KEY_LEFT_CONTROL -> "LCTRL";
            case GLFW.GLFW_KEY_TAB -> "TAB";
            case GLFW.GLFW_KEY_GRAVE_ACCENT -> "GRAVE";
            default -> {
                String name = GLFW.glfwGetKeyName(glfwKey, 0);
                yield name != null ? name.toUpperCase() : ("KEY_" + glfwKey);
            }
        };
    }
}
