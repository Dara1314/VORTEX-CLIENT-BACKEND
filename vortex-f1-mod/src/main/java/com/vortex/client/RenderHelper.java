package com.vortex.client;

import net.minecraft.client.gui.GuiGraphics;

/**
 * Lightweight 2D rendering helpers for rounded panels, glowing borders, HUD cards, and crisp module icons.
 * Uses pure GuiGraphics fill primitives — zero external texture dependencies needed.
 */
public final class RenderHelper {
    private RenderHelper() {}

    public static void drawRoundedRect(GuiGraphics g, int x, int y, int w, int h, int radius, int argb) {
        if (w <= 0 || h <= 0) return;
        int r = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
        if (r <= 1) {
            g.fill(x, y, x + w, y + h, argb);
            return;
        }
        // Core body
        g.fill(x + r, y, x + w - r, y + h, argb);
        g.fill(x, y + r, x + r, y + h - r, argb);
        g.fill(x + w - r, y + r, x + w, y + h - r, argb);
        // Rounded corners
        for (int dy = 0; dy < r; dy++) {
            int dx = (int) Math.floor(Math.sqrt((double) r * r - (double) (r - dy) * (r - dy)));
            int inset = r - dx;
            g.fill(x + inset, y + dy, x + r, y + dy + 1, argb);
            g.fill(x + w - r, y + dy, x + w - inset, y + dy + 1, argb);
            g.fill(x + inset, y + h - dy - 1, x + r, y + h - dy, argb);
            g.fill(x + w - r, y + h - dy - 1, x + w - inset, y + h - dy, argb);
        }
    }

    public static void drawRoundedBorder(GuiGraphics g, int x, int y, int w, int h, int radius, int argb) {
        int r = Math.max(1, Math.min(radius, Math.min(w, h) / 2));
        // Straight edges
        g.fill(x + r, y, x + w - r, y + 1, argb);
        g.fill(x + r, y + h - 1, x + w - r, y + h, argb);
        g.fill(x, y + r, x + 1, y + h - r, argb);
        g.fill(x + w - 1, y + r, x + w, y + h - r, argb);
        // Corner arcs
        for (int dy = 0; dy < r; dy++) {
            int dx = (int) Math.floor(Math.sqrt((double) r * r - (double) (r - dy) * (r - dy)));
            int inset = r - dx;
            g.fill(x + inset, y + dy, x + inset + 1, y + dy + 1, argb);
            g.fill(x + w - inset - 1, y + dy, x + w - inset, y + dy + 1, argb);
            g.fill(x + inset, y + h - dy - 1, x + inset + 1, y + h - dy, argb);
            g.fill(x + w - inset - 1, y + h - dy - 1, x + w - inset, y + h - dy, argb);
        }
    }

    public static int withAlpha(int rgbOrArgb, int alpha) {
        int a = Math.max(0, Math.min(255, alpha));
        return (a << 24) | (rgbOrArgb & 0x00FFFFFF);
    }

    public static void drawScaledText(GuiGraphics g, net.minecraft.client.gui.Font font, String text, float x, float y, float scale, int color, boolean shadow) {
        g.pose().pushPose();
        g.pose().translate(x, y, 0);
        g.pose().scale(scale, scale, 1.0f);
        g.drawString(font, text, 0, 0, color, shadow);
        g.pose().popPose();
    }

    /**
     * Draws clean vector-style icons centered around (cx, cy) inside module cards and buttons.
     */
    public static void drawModuleIcon(GuiGraphics g, String key, int cx, int cy, int color) {
        switch (key) {
            case "camera" -> {
                drawRoundedRect(g, cx - 10, cy - 6, 20, 14, 3, color);
                drawRoundedRect(g, cx - 4, cy - 9, 8, 3, 1, color);
                drawRoundedRect(g, cx - 4, cy - 3, 8, 8, 4, 0xFF151220);
                drawRoundedRect(g, cx - 2, cy - 1, 4, 4, 2, color);
            }
            case "animations" -> {
                for (int i = -7; i <= 7; i++) {
                    g.fill(cx + i, cy - i, cx + i + 2, cy - i + 2, color);
                }
                g.fill(cx - 8, cy + 4, cx - 2, cy + 8, color);
                g.fill(cx + 3, cy - 9, cx + 9, cy - 7, 0xFFEC4899);
                g.fill(cx + 7, cy - 9, cx + 9, cy - 3, 0xFFEC4899);
            }
            case "armor_bar" -> {
                drawRoundedRect(g, cx - 7, cy - 9, 14, 10, 2, color);
                g.fill(cx - 5, cy + 1, cx + 5, cy + 5, color);
                g.fill(cx - 3, cy + 5, cx + 3, cy + 8, color);
                g.fill(cx - 1, cy + 8, cx + 1, cy + 10, color);
                g.fill(cx, cy - 7, cx + 5, cy + 4, 0x66151220);
            }
            case "armor_status" -> {
                g.fill(cx - 8, cy - 8, cx - 3, cy - 5, color);
                g.fill(cx + 3, cy - 8, cx + 8, cy - 5, color);
                g.fill(cx - 10, cy - 5, cx + 10, cy - 1, color);
                g.fill(cx - 6, cy - 1, cx + 6, cy + 9, color);
            }
            case "attack_indicator" -> {
                for (int i = -7; i <= 7; i++) {
                    g.fill(cx + i, cy - i, cx + i + 2, cy - i + 2, color);
                }
                g.fill(cx - 8, cy - 8, cx - 2, cy - 7, color);
                g.fill(cx - 8, cy - 8, cx - 7, cy - 2, color);
            }
            case "block_overlay", "block_indicator" -> {
                drawRoundedBorder(g, cx - 8, cy - 8, 16, 16, 2, color);
                g.fill(cx - 8, cy - 1, cx + 8, cy, withAlpha(color, 180));
                g.fill(cx - 1, cy - 8, cx, cy + 8, withAlpha(color, 180));
            }
            case "boss_bar" -> {
                g.fill(cx - 9, cy + 3, cx + 9, cy + 7, color);
                g.fill(cx - 9, cy - 5, cx - 6, cy + 3, color);
                g.fill(cx - 2, cy - 8, cx + 2, cy + 3, color);
                g.fill(cx + 6, cy - 5, cx + 9, cy + 3, color);
            }
            case "fps", "ping" -> {
                drawRoundedBorder(g, cx - 9, cy - 7, 18, 14, 6, color);
                g.fill(cx, cy + 1, cx + 6, cy - 4, 0xFF22C55E);
                g.fill(cx - 1, cy - 1, cx + 2, cy + 2, color);
                g.fill(cx - 6, cy + 7, cx + 6, cy + 9, withAlpha(color, 180));
            }
            case "keystrokes" -> {
                drawRoundedRect(g, cx - 4, cy - 9, 8, 7, 2, color);
                drawRoundedRect(g, cx - 12, cy + 1, 7, 7, 2, color);
                drawRoundedRect(g, cx - 4, cy + 1, 8, 7, 2, color);
                drawRoundedRect(g, cx + 5, cy + 1, 7, 7, 2, color);
            }
            case "potion" -> {
                g.fill(cx - 3, cy - 9, cx + 3, cy - 6, color);
                g.fill(cx - 2, cy - 6, cx + 2, cy - 3, color);
                drawRoundedRect(g, cx - 7, cy - 3, 14, 12, 4, color);
                g.fill(cx - 5, cy + 2, cx + 5, cy + 7, 0xFFEC4899);
            }
            case "crosshair" -> {
                drawRoundedBorder(g, cx - 7, cy - 7, 14, 14, 7, color);
                g.fill(cx - 10, cy - 1, cx - 4, cy + 1, color);
                g.fill(cx + 4, cy - 1, cx + 10, cy + 1, color);
                g.fill(cx - 1, cy - 10, cx + 1, cy - 4, color);
                g.fill(cx - 1, cy + 4, cx + 1, cy + 10, color);
            }
            case "cps" -> {
                drawRoundedRect(g, cx - 7, cy - 9, 14, 18, 5, color);
                g.fill(cx - 1, cy - 9, cx + 1, cy - 1, 0xFF151220);
                g.fill(cx - 7, cy - 1, cx + 7, cy, 0xFF151220);
                g.fill(cx - 5, cy - 7, cx - 1, cy - 2, 0xFFEF4444);
            }
            case "coordinates" -> {
                drawRoundedRect(g, cx - 3, cy - 9, 6, 12, 3, color);
                g.fill(cx - 1, cy + 3, cx + 1, cy + 9, color);
                g.fill(cx - 1, cy - 6, cx + 1, cy - 4, 0xFF151220);
            }
            case "scoreboard" -> {
                drawRoundedRect(g, cx - 9, cy - 8, 18, 16, 2, withAlpha(color, 65));
                drawRoundedBorder(g, cx - 9, cy - 8, 18, 16, 2, color);
                g.fill(cx - 6, cy - 5, cx + 6, cy - 3, 0xFFEF4444);
                g.fill(cx - 6, cy, cx + 3, cy + 2, color);
                g.fill(cx - 6, cy + 4, cx + 4, cy + 6, color);
            }
            case "zoom" -> {
                drawRoundedBorder(g, cx - 8, cy - 8, 12, 12, 6, color);
                for (int i = 0; i < 6; i++) {
                    g.fill(cx + 2 + i, cy + 2 + i, cx + 4 + i, cy + 4 + i, color);
                }
            }
            case "uhc" -> {
                drawRoundedRect(g, cx - 6, cy - 5, 12, 12, 4, 0xFFFACC15);
                g.fill(cx - 1, cy - 9, cx + 1, cy - 5, 0xFF854D0E);
                g.fill(cx + 1, cy - 9, cx + 4, cy - 7, 0xFF22C55E);
            }
            case "backpacks" -> {
                drawRoundedRect(g, cx - 7, cy - 7, 14, 15, 3, color);
                g.fill(cx - 4, cy - 10, cx + 4, cy - 7, color);
                g.fill(cx - 5, cy + 1, cx + 5, cy + 6, 0x66151220);
            }
            case "auto_text" -> {
                drawRoundedRect(g, cx - 9, cy - 7, 18, 12, 3, color);
                g.fill(cx - 4, cy + 5, cx - 1, cy + 9, color);
                g.fill(cx - 6, cy - 3, cx + 6, cy - 1, 0xFF151220);
                g.fill(cx - 6, cy + 1, cx + 3, cy + 3, 0xFF151220);
            }
            case "auto_hide" -> {
                drawRoundedBorder(g, cx - 9, cy - 5, 18, 10, 5, color);
                drawRoundedRect(g, cx - 3, cy - 3, 6, 6, 3, color);
            }
            default -> {
                drawRoundedRect(g, cx - 7, cy - 7, 14, 14, 3, color);
            }
        }
    }
}
