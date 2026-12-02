package com.vortex.client;

import com.vortex.client.modules.VortexModule;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

/**
 * Interactive drag-and-drop HUD Layout Editor inside Minecraft gameplay.
 * Supports dragging HUD widgets, corner/scroll resizing, transparency adjustment, preview, save, and reset.
 */
public class HudEditorScreen extends Screen {
    private final Screen parent;
    private VortexModule selected = null;
    private VortexModule dragging = null;
    private VortexModule resizing = null;
    private float dragOffsetX = 0f;
    private float dragOffsetY = 0f;

    public HudEditorScreen(Screen parent) {
        super(Component.literal("VORTEX HUD Editor"));
        this.parent = parent;
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        g.fill(0, 0, this.width, this.height, 0x33050409);
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        this.renderBackground(g, mouseX, mouseY, partialTick);

        // Draw subtle alignment center crosshairs
        g.fill(this.width / 2, 34, this.width / 2 + 1, this.height, 0x22FFFFFF);
        g.fill(0, this.height / 2, this.width, this.height / 2 + 1, 0x22FFFFFF);

        // Render all HUD modules in preview mode
        for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
            if (!mod.isHudElement()) continue;
            mod.renderHud(g, this.minecraft, partialTick, true);

            int x = Math.round(mod.getHudX());
            int y = Math.round(mod.getHudY());
            int w = mod.getLastWidth();
            int h = mod.getLastHeight();
            boolean isSel = mod == selected;
            boolean hovered = mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;

            int border = isSel ? 0xFFEF4444 : (hovered ? 0xFFEC4899 : (mod.isEnabled() ? 0x8822C55E : 0x44FFFFFF));
            RenderHelper.drawRoundedBorder(g, x - 2, y - 2, w + 4, h + 4, 4, border);

            // Resize handle on bottom-right corner
            if (isSel || hovered) {
                g.fill(x + w - 3, y + h - 3, x + w + 3, y + h + 3, 0xFFEF4444);
                RenderHelper.drawScaledText(g, this.font, mod.getName() + (mod.isEnabled() ? "" : " (Off)"), x, y - 9, 0.72f, 0xFFE2E8F0, true);
            }
        }

        // Top Floating Toolbar
        int barW = Math.min(540, this.width - 20);
        int barX = (this.width - barW) / 2;
        int barY = 6;
        RenderHelper.drawRoundedRect(g, barX, barY, barW, 28, 7, 0xDF100E18);
        RenderHelper.drawRoundedBorder(g, barX, barY, barW, 28, 7, 0xAAEF4444);

        g.drawString(this.font, "HUD EDITOR", barX + 10, barY + 10, 0xFFEF4444, true);

        if (selected != null) {
            String info = selected.getName() + "  Scale:" + String.format("%.1fx", selected.getHudScale()) + "  Alpha:" + selected.getHudBgAlpha();
            RenderHelper.drawScaledText(g, this.font, info, barX + 78, barY + 11, 0.8f, 0xFFE2E8F0, false);

            // Scale -/+ and Opacity -/+ buttons
            int ctrlX = barX + barW - 246;
            drawMiniBtn(g, ctrlX, barY + 5, 22, 18, "S-");
            drawMiniBtn(g, ctrlX + 24, barY + 5, 22, 18, "S+");
            drawMiniBtn(g, ctrlX + 50, barY + 5, 22, 18, "A-");
            drawMiniBtn(g, ctrlX + 74, barY + 5, 22, 18, "A+");
        } else {
            RenderHelper.drawScaledText(g, this.font, "Drag widgets to move | Scroll or corner to resize", barX + 82, barY + 11, 0.78f, 0xFF94A3B8, false);
        }

        // Reset & Save & Close
        drawActionBtn(g, barX + barW - 144, barY + 5, 68, 18, "Reset Pos", 0xFF7F1D1D);
        drawActionBtn(g, barX + barW - 72, barY + 5, 64, 18, "Save", 0xFF22C55E);
    }

    private void drawMiniBtn(GuiGraphics g, int x, int y, int w, int h, String txt) {
        RenderHelper.drawRoundedRect(g, x, y, w, h, 4, 0xFF272438);
        g.drawCenteredString(this.font, txt, x + w / 2, y + 5, 0xFFFFFFFF);
    }

    private void drawActionBtn(GuiGraphics g, int x, int y, int w, int h, String txt, int col) {
        RenderHelper.drawRoundedRect(g, x, y, w, h, 4, col);
        g.drawCenteredString(this.font, txt, x + w / 2, y + 5, col == 0xFF22C55E ? 0xFF04140A : 0xFFFFFFFF);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        int barW = Math.min(540, this.width - 20);
        int barX = (this.width - barW) / 2;
        int barY = 6;

        if (selected != null) {
            int ctrlX = barX + barW - 246;
            if (hit(mouseX, mouseY, ctrlX, barY + 5, 22, 18)) { selected.setHudScale(selected.getHudScale() - 0.1f); return true; }
            if (hit(mouseX, mouseY, ctrlX + 24, barY + 5, 22, 18)) { selected.setHudScale(selected.getHudScale() + 0.1f); return true; }
            if (hit(mouseX, mouseY, ctrlX + 50, barY + 5, 22, 18)) { selected.setHudBgAlpha(selected.getHudBgAlpha() - 20); return true; }
            if (hit(mouseX, mouseY, ctrlX + 74, barY + 5, 22, 18)) { selected.setHudBgAlpha(selected.getHudBgAlpha() + 20); return true; }
        }

        if (hit(mouseX, mouseY, barX + barW - 144, barY + 5, 68, 18)) {
            ModuleManager.getInstance().resetAllHudPositions();
            VortexConfig.getInstance().saveHud();
            return true;
        }
        if (hit(mouseX, mouseY, barX + barW - 72, barY + 5, 64, 18)) {
            VortexConfig.getInstance().saveAll();
            this.minecraft.setScreen(parent);
            return true;
        }

        for (VortexModule mod : ModuleManager.getInstance().getAllModules()) {
            if (!mod.isHudElement()) continue;
            int x = Math.round(mod.getHudX());
            int y = Math.round(mod.getHudY());
            int w = mod.getLastWidth();
            int h = mod.getLastHeight();

            if (hit(mouseX, mouseY, x + w - 5, y + h - 5, 10, 10)) {
                selected = mod;
                resizing = mod;
                return true;
            }
            if (hit(mouseX, mouseY, x - 2, y - 2, w + 4, h + 4)) {
                selected = mod;
                dragging = mod;
                dragOffsetX = (float) mouseX - mod.getHudX();
                dragOffsetY = (float) mouseY - mod.getHudY();
                return true;
            }
        }
        selected = null;
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseDragged(double mouseX, double mouseY, int button, double dragX, double dragY) {
        if (dragging != null) {
            float nx = Math.max(2f, Math.min(this.width - dragging.getLastWidth() - 2f, (float) mouseX - dragOffsetX));
            float ny = Math.max(36f, Math.min(this.height - dragging.getLastHeight() - 2f, (float) mouseY - dragOffsetY));
            dragging.setHudPosition(nx, ny);
            return true;
        }
        if (resizing != null) {
            float newW = (float) mouseX - resizing.getHudX();
            float baseW = Math.max(24f, resizing.getLastWidth() / resizing.getHudScale());
            resizing.setHudScale(newW / baseW);
            return true;
        }
        return super.mouseDragged(mouseX, mouseY, button, dragX, dragY);
    }

    @Override
    public boolean mouseReleased(double mouseX, double mouseY, int button) {
        if (dragging != null || resizing != null) {
            dragging = null;
            resizing = null;
            VortexConfig.getInstance().saveHud();
            return true;
        }
        return super.mouseReleased(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        if (selected != null) {
            selected.setHudScale(selected.getHudScale() + (scrollY > 0 ? 0.1f : -0.1f));
            VortexConfig.getInstance().saveHud();
            return true;
        }
        return super.mouseScrolled(mouseX, mouseY, scrollX, scrollY);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE) {
            VortexConfig.getInstance().saveAll();
            this.minecraft.setScreen(parent);
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private static boolean hit(double mx, double my, int x, int y, int w, int h) {
        return mx >= x && mx <= x + w && my >= y && my <= y + h;
    }
}
