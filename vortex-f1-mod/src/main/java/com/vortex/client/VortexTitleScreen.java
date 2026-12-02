package com.vortex.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.multiplayer.JoinMultiplayerScreen;
import net.minecraft.client.gui.screens.options.OptionsScreen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.resources.ResourceLocation;
import org.lwjgl.glfw.GLFW;

/**
 * Custom VORTEX CLIENT 2.0 Title Screen matching the purple fantasy covens artwork.
 */
public class VortexTitleScreen extends TitleScreen {
    private static final ResourceLocation TITLE_BG = ResourceLocation.fromNamespaceAndPath("vortex_f1", "textures/gui/title_bg.png");
    private static final int BTN_W = 136;
    private static final int BTN_H = 18;
    private static final int BTN_GAP = 4;

    public VortexTitleScreen() {
        super(false);
    }

    @Override
    protected void init() {
        this.clearWidgets();
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        g.blit(RenderType::guiTextured, TITLE_BG, 0, 0, 0f, 0f, this.width, this.height, this.width, this.height);

        int bx = Math.max(26, (int) (this.width * 0.105f));
        int by = Math.max(58, (int) (this.height * 0.275f));

        String[] labels = { "SINGLEPLAYER", "MULTIPLAYER", "MODS VC", "STORE", "OPTIONS", "QUIT GAME" };
        for (int i = 0; i < labels.length; i++) {
            int y = by + i * (BTN_H + BTN_GAP);
            boolean hov = hit(mouseX, mouseY, bx, y, BTN_W, BTN_H);
            if (hov) {
                RenderHelper.drawRoundedRect(g, bx, y, BTN_W, BTN_H, 4, 0x55A855F7);
                RenderHelper.drawRoundedBorder(g, bx, y, BTN_W, BTN_H, 4, 0xFFE879F9);
            } else {
                RenderHelper.drawRoundedRect(g, bx, y, BTN_W, BTN_H, 4, 0x220E091A);
                RenderHelper.drawRoundedBorder(g, bx, y, BTN_W, BTN_H, 4, 0x559333EA);
            }
            g.drawCenteredString(this.font, labels[i], bx + BTN_W / 2, y + 5, hov ? 0xFFFFFFFF : 0xFFE2E8F0);
        }
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0 || this.minecraft == null) return super.mouseClicked(mouseX, mouseY, button);
        int bx = Math.max(26, (int) (this.width * 0.105f));
        int by = Math.max(58, (int) (this.height * 0.275f));

        if (hit(mouseX, mouseY, bx, by, BTN_W, BTN_H)) {
            this.minecraft.setScreen(new SelectWorldScreen(this));
            return true;
        }
        if (hit(mouseX, mouseY, bx, by + (BTN_H + BTN_GAP), BTN_W, BTN_H)) {
            this.minecraft.setScreen(new JoinMultiplayerScreen(this));
            return true;
        }
        if (hit(mouseX, mouseY, bx, by + (BTN_H + BTN_GAP) * 2, BTN_W, BTN_H)) {
            this.minecraft.setScreen(new VortexMenuScreen());
            return true;
        }
        if (hit(mouseX, mouseY, bx, by + (BTN_H + BTN_GAP) * 3, BTN_W, BTN_H)) {
            this.minecraft.setScreen(new VortexMenuScreen());
            return true;
        }
        if (hit(mouseX, mouseY, bx, by + (BTN_H + BTN_GAP) * 4, BTN_W, BTN_H)) {
            this.minecraft.setScreen(new OptionsScreen(this, this.minecraft.options));
            return true;
        }
        if (hit(mouseX, mouseY, bx, by + (BTN_H + BTN_GAP) * 5, BTN_W, BTN_H)) {
            this.minecraft.stop();
            return true;
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE) return true;
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private static boolean hit(double mx, double my, int x, int y, int w, int h) {
        return mx >= x && mx <= x + w && my >= y && my <= y + h;
    }
}
