package com.vortex.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.ShareToLanScreen;
import net.minecraft.client.gui.screens.TitleScreen;
import net.minecraft.client.gui.screens.advancements.AdvancementsScreen;
import net.minecraft.client.gui.screens.achievement.StatsScreen;
import net.minecraft.client.gui.screens.options.OptionsScreen;
import org.lwjgl.glfw.GLFW;

/**
 * Custom VORTEX purple-pill Game Menu (PauseScreen) matching VortexTitleScreen.
 */
public class VortexPauseScreen extends PauseScreen {
    private static final int BTN_W = 220;
    private static final int BTN_H = 22;
    private static final int GAP = 6;

    public VortexPauseScreen(boolean showPauseMenu) {
        super(showPauseMenu);
    }

    @Override
    protected void init() {
        this.clearWidgets();
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        this.renderBackground(g, mouseX, mouseY, partialTick);
        g.fill(0, 0, this.width, this.height, 0x55080512);

        int cx = this.width / 2;
        int topY = Math.max(24, this.height / 2 - 95);

        String title = "GAME MENU";
        int tw = Math.round(this.font.width(title) * 1.4f);
        RenderHelper.drawScaledText(g, this.font, title, cx - tw / 2f, topY, 1.4f, 0xFFFFFFFF, true);
        g.fill(cx - BTN_W / 2 + 8, topY + 16, cx + BTN_W / 2 - 8, topY + 17, 0xAA7E22CE);

        int bx = cx - BTN_W / 2;
        int by = topY + 26;
        int halfW = (BTN_W - 6) / 2;
        boolean singleplayer = this.minecraft != null && this.minecraft.hasSingleplayerServer();

        drawPill(g, bx, by, BTN_W, BTN_H, "Back to Game", true, mouseX, mouseY);
        by += BTN_H + GAP;

        drawPill(g, bx, by, halfW, BTN_H, "Advancements", true, mouseX, mouseY);
        drawPill(g, bx + halfW + 6, by, halfW, BTN_H, "Statistics", true, mouseX, mouseY);
        by += BTN_H + GAP;

        drawPill(g, bx, by, BTN_W, BTN_H, "Mods VC", true, mouseX, mouseY);
        by += BTN_H + GAP;

        drawPill(g, bx, by, halfW, BTN_H, "Options...", true, mouseX, mouseY);
        drawPill(g, bx + halfW + 6, by, halfW, BTN_H, "Open to LAN", singleplayer, mouseX, mouseY);
        by += BTN_H + GAP;

        drawPill(g, bx, by, BTN_W, BTN_H, singleplayer ? "Save and Quit to Title" : "Disconnect", true, mouseX, mouseY);
    }

    private void drawPill(GuiGraphics g, int x, int y, int w, int h, String label, boolean enabled, int mx, int my) {
        boolean hov = enabled && mx >= x && mx <= x + w && my >= y && my <= y + h;
        int bg = !enabled ? 0x88100C18 : (hov ? 0xE622163C : 0xD4140D24);
        int border = !enabled ? 0x444B5563 : (hov ? 0xFFC084FC : 0xAA7E22CE);
        RenderHelper.drawRoundedRect(g, x, y, w, h, 6, bg);
        RenderHelper.drawRoundedBorder(g, x, y, w, h, 6, border);
        int col = enabled ? 0xFFFFFFFF : 0xFF64748B;
        g.drawCenteredString(this.font, label, x + w / 2, y + (h - 8) / 2, col);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0 || this.minecraft == null) return super.mouseClicked(mouseX, mouseY, button);
        int cx = this.width / 2;
        int topY = Math.max(24, this.height / 2 - 95);
        int bx = cx - BTN_W / 2;
        int by = topY + 26;
        int halfW = (BTN_W - 6) / 2;
        boolean singleplayer = this.minecraft.hasSingleplayerServer();

        if (hit(mouseX, mouseY, bx, by, BTN_W, BTN_H)) {
            this.minecraft.setScreen(null);
            this.minecraft.mouseHandler.grabMouse();
            return true;
        }
        by += BTN_H + GAP;

        if (hit(mouseX, mouseY, bx, by, halfW, BTN_H) && this.minecraft.player != null) {
            this.minecraft.setScreen(new AdvancementsScreen(this.minecraft.player.connection.getAdvancements(), this));
            return true;
        }
        if (hit(mouseX, mouseY, bx + halfW + 6, by, halfW, BTN_H) && this.minecraft.player != null) {
            this.minecraft.setScreen(new StatsScreen(this, this.minecraft.player.getStats()));
            return true;
        }
        by += BTN_H + GAP;

        if (hit(mouseX, mouseY, bx, by, BTN_W, BTN_H)) {
            this.minecraft.setScreen(new VortexMenuScreen());
            return true;
        }
        by += BTN_H + GAP;

        if (hit(mouseX, mouseY, bx, by, halfW, BTN_H)) {
            this.minecraft.setScreen(new OptionsScreen(this, this.minecraft.options));
            return true;
        }
        if (singleplayer && hit(mouseX, mouseY, bx + halfW + 6, by, halfW, BTN_H)) {
            this.minecraft.setScreen(new ShareToLanScreen(this));
            return true;
        }
        by += BTN_H + GAP;

        if (hit(mouseX, mouseY, bx, by, BTN_W, BTN_H)) {
            if (this.minecraft.level != null) {
                this.minecraft.level.disconnect();
            }
            this.minecraft.disconnect(new VortexTitleScreen());
            this.minecraft.setScreen(new VortexTitleScreen());
            return true;
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE && this.minecraft != null) {
            this.minecraft.setScreen(null);
            this.minecraft.mouseHandler.grabMouse();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private static boolean hit(double mx, double my, int x, int y, int w, int h) {
        return mx >= x && mx <= x + w && my >= y && my <= y + h;
    }
}
