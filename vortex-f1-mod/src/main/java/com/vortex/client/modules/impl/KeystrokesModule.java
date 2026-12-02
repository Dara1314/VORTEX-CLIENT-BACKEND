package com.vortex.client.modules.impl;

import com.vortex.client.KeyHandler;
import com.vortex.client.RenderHelper;
import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.Options;
import net.minecraft.client.gui.GuiGraphics;

public class KeystrokesModule extends VortexModule {
    public final ModuleSetting showMouseButtons = registerSetting(ModuleSetting.bool("showMouse", "Show LMB / RMB", "Render left and right mouse key boxes with CPS", true));
    public final ModuleSetting showSpacebar = registerSetting(ModuleSetting.bool("showSpace", "Show Spacebar", "Render SPACE jump key bar", true));
    public final ModuleSetting showCps = registerSetting(ModuleSetting.bool("showCps", "Show Click Rate", "Display live CPS on mouse boxes", true));
    public final ModuleSetting pressedColor = registerSetting(ModuleSetting.color("pressedColor", "Pressed Key Color", "Highlight color while key is pressed", 0xFFEF4444));
    public final ModuleSetting textColor = registerSetting(ModuleSetting.color("textColor", "Key Text Color", "Label color on keycaps", 0xFFFFFFFF));

    public KeystrokesModule() {
        super("keystrokes", "Keystrokes", "Real-time WASD, LMB/RMB, and Spacebar overlay with key highlighting.", "keystrokes", true, true, 12, 100, Category.HUD, Category.PVP);
    }

    @Override
    public void renderHud(GuiGraphics gfx, Minecraft client, float tickDelta, boolean previewMode) {
        Options opts = client.options;
        int keyW = 24;
        int keyH = 22;
        int gap = 3;
        int totalW = keyW * 3 + gap * 2;
        int totalH = keyH * 2 + gap;
        if (showMouseButtons.asBool()) totalH += 22 + gap;
        if (showSpacebar.asBool()) totalH += 16 + gap;
        updateBounds(totalW, totalH);

        gfx.pose().pushPose();
        gfx.pose().translate(getHudX(), getHudY(), 0);
        gfx.pose().scale(getHudScale(), getHudScale(), 1.0f);

        drawKeyBox(gfx, client, "W", keyW + gap, 0, keyW, keyH, opts.keyUp.isDown());
        drawKeyBox(gfx, client, "A", 0, keyH + gap, keyW, keyH, opts.keyLeft.isDown());
        drawKeyBox(gfx, client, "S", keyW + gap, keyH + gap, keyW, keyH, opts.keyDown.isDown());
        drawKeyBox(gfx, client, "D", (keyW + gap) * 2, keyH + gap, keyW, keyH, opts.keyRight.isDown());

        int yCursor = (keyH + gap) * 2;
        if (showMouseButtons.asBool()) {
            int mbW = (totalW - gap) / 2;
            String lLabel = showCps.asBool() ? "LMB " + KeyHandler.getLeftCps() : "LMB";
            String rLabel = showCps.asBool() ? "RMB " + KeyHandler.getRightCps() : "RMB";
            drawKeyBox(gfx, client, lLabel, 0, yCursor, mbW, 22, opts.keyAttack.isDown());
            drawKeyBox(gfx, client, rLabel, mbW + gap, yCursor, mbW, 22, opts.keyUse.isDown());
            yCursor += 22 + gap;
        }

        if (showSpacebar.asBool()) {
            boolean down = opts.keyJump.isDown();
            int bg = down ? RenderHelper.withAlpha(pressedColor.asColor(), 205) : RenderHelper.withAlpha(0x0E0C16, Math.max(90, getHudBgAlpha()));
            RenderHelper.drawRoundedRect(gfx, 0, yCursor, totalW, 15, 3, bg);
            RenderHelper.drawRoundedBorder(gfx, 0, yCursor, totalW, 15, 3, down ? 0xFFFFFFFF : 0x55FFFFFF);
            int barW = totalW - 22;
            gfx.fill(11, yCursor + 7, 11 + barW, yCursor + 9, textColor.asColor());
        }

        gfx.pose().popPose();
    }

    private void drawKeyBox(GuiGraphics gfx, Minecraft client, String label, int x, int y, int w, int h, boolean pressed) {
        int bg = pressed
            ? RenderHelper.withAlpha(pressedColor.asColor(), 210)
            : RenderHelper.withAlpha(0x0E0C16, Math.max(90, getHudBgAlpha()));
        RenderHelper.drawRoundedRect(gfx, x, y, w, h, 3, bg);
        RenderHelper.drawRoundedBorder(gfx, x, y, w, h, 3, pressed ? 0xFFFFFFFF : 0x44A855F7);

        int tw = client.font.width(label);
        if (tw > w - 4) {
            float sc = Math.max(0.62f, (float) (w - 4) / tw);
            int sw = Math.round(tw * sc);
            RenderHelper.drawScaledText(gfx, client.font, label, x + (w - sw) / 2f, y + (h - 7 * sc) / 2f, sc, textColor.asColor(), true);
        } else {
            gfx.drawString(client.font, label, x + (w - tw) / 2, y + (h - 8) / 2, textColor.asColor(), true);
        }
    }
}
