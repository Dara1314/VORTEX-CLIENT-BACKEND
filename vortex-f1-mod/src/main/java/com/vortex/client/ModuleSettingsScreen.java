package com.vortex.client;

import com.vortex.client.modules.VortexModule;
import com.vortex.client.settings.ModuleSetting;
import com.vortex.client.settings.SettingType;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

import java.util.List;

/**
 * Per-module configuration screen with toggles, draggable sliders, color swatches, keybinds, and text inputs.
 */
public class ModuleSettingsScreen extends Screen {
    private static final int[] COLOR_SWATCHES = {
        0xFFFFFFFF, 0xFFEF4444, 0xFFEC4899, 0xFFA855F7,
        0xFF22C55E, 0xFF38BDF8, 0xFFFACC15, 0xFFF97316
    };

    private final Screen parent;
    private final VortexModule module;
    private ModuleSetting activeSlider = null;
    private int activeSliderX = 0;
    private int activeSliderW = 140;
    private ModuleSetting listeningKeySetting = null;
    private ModuleSetting focusedTextSetting = null;
    private int scrollOffset = 0;

    public ModuleSettingsScreen(Screen parent, VortexModule module) {
        super(Component.literal(module.getName() + " Settings"));
        this.parent = parent;
        this.module = module;
    }

    public boolean isWaitingForKey() {
        return listeningKeySetting != null;
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    @Override
    public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        g.fill(0, 0, this.width, this.height, 0x66050409);
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        this.renderBackground(g, mouseX, mouseY, partialTick);

        int panelW = Math.min(500, this.width - 36);
        int panelH = Math.min(340, this.height - 32);
        int px = (this.width - panelW) / 2;
        int py = (this.height - panelH) / 2;

        RenderHelper.drawRoundedRect(g, px, py, panelW, panelH, 10, 0xDF100E18);
        RenderHelper.drawRoundedBorder(g, px, py, panelW, panelH, 10, 0xAAEF4444);

        // Header
        RenderHelper.drawModuleIcon(g, module.getIconKey(), px + 24, py + 24, 0xFFFFFFFF);
        g.drawString(this.font, module.getName().toUpperCase(), px + 44, py + 13, 0xFFFFFFFF, true);
        RenderHelper.drawScaledText(g, this.font, module.getDescription(), px + 44, py + 26, 0.8f, 0xFF94A3B8, false);

        // Enable toggle badge on top-right
        int togW = 74;
        int togX = px + panelW - togW - 44;
        int togY = py + 13;
        boolean en = module.isEnabled();
        RenderHelper.drawRoundedRect(g, togX, togY, togW, 20, 6, en ? 0xFF22C55E : 0xFF334155);
        String togTxt = en ? "Enabled" : "Disabled";
        g.drawString(this.font, togTxt, togX + (togW - this.font.width(togTxt)) / 2, togY + 6, en ? 0xFF04140A : 0xFFE2E8F0, false);

        // Back/Close [X]
        int closeX = px + panelW - 34;
        RenderHelper.drawRoundedRect(g, closeX, togY, 20, 20, 5, 0xFF262335);
        g.drawString(this.font, "X", closeX + 7, togY + 6, 0xFFFFFFFF, false);

        // Compatibility notice strip
        g.fill(px + 14, py + 43, px + panelW - 14, py + 44, 0x33A855F7);
        RenderHelper.drawScaledText(
            g, this.font,
            "Status: " + module.getCompatibilityNote(this.minecraft) + (module.isHudElement() ? " | HUD Element" : ""),
            px + 16, py + 48, 0.78f, 0xFF4ADE80, false
        );

        // Scrollable Settings Rows
        int listX = px + 16;
        int listY = py + 64;
        int listW = panelW - 32;
        int listH = panelH - 110;
        g.enableScissor(listX, listY, listX + listW, listY + listH);

        List<ModuleSetting> settings = module.getSettings();
        if (settings.isEmpty()) {
            g.drawCenteredString(this.font, "No extra settings required for this module.", px + panelW / 2, listY + 40, 0xFF94A3B8);
        } else {
            int rowH = 38;
            for (int i = 0; i < settings.size(); i++) {
                ModuleSetting s = settings.get(i);
                int ry = listY + i * rowH - scrollOffset;
                if (ry + rowH < listY || ry > listY + listH) continue;

                RenderHelper.drawRoundedRect(g, listX, ry, listW, rowH - 5, 6, 0xAA181524);
                RenderHelper.drawRoundedBorder(g, listX, ry, listW, rowH - 5, 6, 0x33FFFFFF);
                g.drawString(this.font, s.getName(), listX + 10, ry + 6, 0xFFF8FAFC, false);
                RenderHelper.drawScaledText(g, this.font, s.getDescription(), listX + 10, ry + 19, 0.72f, 0xFF94A3B8, false);

                renderControl(g, s, listX + listW - 156, ry + 6, 146, 21);
            }
        }
        g.disableScissor();

        // Bottom Footer Actions
        int footY = py + panelH - 36;
        RenderHelper.drawRoundedRect(g, px + 16, footY, 108, 22, 6, 0xFF7F1D1D);
        g.drawCenteredString(this.font, "Reset Module", px + 16 + 54, footY + 7, 0xFFFFFFFF);

        if (module.isHudElement()) {
            RenderHelper.drawRoundedRect(g, px + 132, footY, 100, 22, 6, 0xFF4C1D95);
            g.drawCenteredString(this.font, "HUD Editor", px + 132 + 50, footY + 7, 0xFFFFFFFF);
        }

        RenderHelper.drawRoundedRect(g, px + panelW - 116, footY, 100, 22, 6, 0xFFE11D48);
        g.drawCenteredString(this.font, "Save & Back", px + panelW - 116 + 50, footY + 7, 0xFFFFFFFF);
    }

    private void renderControl(GuiGraphics g, ModuleSetting s, int cx, int cy, int cw, int ch) {
        switch (s.getType()) {
            case BOOLEAN -> {
                boolean on = s.asBool();
                int bw = 56;
                int bx = cx + cw - bw;
                RenderHelper.drawRoundedRect(g, bx, cy, bw, ch, 5, on ? 0xFF22C55E : 0xFF334155);
                g.drawCenteredString(this.font, on ? "ON" : "OFF", bx + bw / 2, cy + 6, on ? 0xFF04140A : 0xFFE2E8F0);
            }
            case INT, DOUBLE -> {
                RenderHelper.drawRoundedRect(g, cx, cy + 7, cw, 6, 3, 0xFF282438);
                double norm = (s.asDouble() - s.getMin()) / Math.max(0.0001, (s.getMax() - s.getMin()));
                norm = Math.max(0.0, Math.min(1.0, norm));
                int fillW = (int) Math.round(cw * norm);
                RenderHelper.drawRoundedRect(g, cx, cy + 7, Math.max(4, fillW), 6, 3, 0xFFE11D48);
                RenderHelper.drawRoundedRect(g, cx + fillW - 4, cy + 4, 8, 12, 3, 0xFFFFFFFF);
                String valTxt = s.getType() == SettingType.INT ? String.valueOf(s.asInt()) : String.format("%.2f", s.asDouble());
                RenderHelper.drawScaledText(g, this.font, valTxt, cx + cw - this.font.width(valTxt) * 0.78f, cy - 2, 0.78f, 0xFFF8FAFC, false);
            }
            case COLOR -> {
                int sw = 15;
                int gap = 3;
                int curColor = s.asColor();
                for (int i = 0; i < COLOR_SWATCHES.length; i++) {
                    int sx = cx + i * (sw + gap);
                    if (sx + sw > cx + cw) break;
                    RenderHelper.drawRoundedRect(g, sx, cy + 3, sw, 15, 3, COLOR_SWATCHES[i]);
                    if ((COLOR_SWATCHES[i] & 0xFFFFFF) == (curColor & 0xFFFFFF)) {
                        RenderHelper.drawRoundedBorder(g, sx - 1, cy + 2, sw + 2, 17, 3, 0xFFFFFFFF);
                    }
                }
            }
            case CHOICE -> {
                RenderHelper.drawRoundedRect(g, cx, cy, cw, ch, 5, 0xFF2A263D);
                RenderHelper.drawRoundedBorder(g, cx, cy, cw, ch, 5, 0x66EC4899);
                g.drawCenteredString(this.font, s.asString(), cx + cw / 2, cy + 6, 0xFFFFFFFF);
            }
            case STRING -> {
                boolean focused = focusedTextSetting == s;
                RenderHelper.drawRoundedRect(g, cx, cy, cw, ch, 5, 0xFF0E0C16);
                RenderHelper.drawRoundedBorder(g, cx, cy, cw, ch, 5, focused ? 0xFFE11D48 : 0x55FFFFFF);
                String txt = s.asString() + (focused ? "_" : "");
                if (txt.length() > 18) txt = txt.substring(txt.length() - 18);
                g.drawString(this.font, txt, cx + 6, cy + 6, 0xFFFFFFFF, false);
            }
            case KEYBIND -> {
                boolean listening = listeningKeySetting == s;
                RenderHelper.drawRoundedRect(g, cx, cy, cw, ch, 5, listening ? 0xFFE11D48 : 0xFF2A263D);
                String lbl = listening ? "Press Key..." : KeyHandler.getKeyName(s.asInt());
                g.drawCenteredString(this.font, lbl, cx + cw / 2, cy + 6, 0xFFFFFFFF);
            }
        }
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        int panelW = Math.min(500, this.width - 36);
        int panelH = Math.min(340, this.height - 32);
        int px = (this.width - panelW) / 2;
        int py = (this.height - panelH) / 2;

        // Top-right toggle & close
        int togW = 74;
        int togX = px + panelW - togW - 44;
        int togY = py + 13;
        if (hit(mouseX, mouseY, togX, togY, togW, 20)) {
            module.toggle();
            VortexConfig.getInstance().saveModules();
            return true;
        }
        int closeX = px + panelW - 34;
        if (hit(mouseX, mouseY, closeX, togY, 20, 20)) {
            closeBack();
            return true;
        }

        // Footer buttons
        int footY = py + panelH - 36;
        if (hit(mouseX, mouseY, px + 16, footY, 108, 22)) {
            module.resetAll();
            VortexConfig.getInstance().saveAll();
            return true;
        }
        if (module.isHudElement() && hit(mouseX, mouseY, px + 132, footY, 100, 22)) {
            VortexConfig.getInstance().saveAll();
            this.minecraft.setScreen(new HudEditorScreen(this));
            return true;
        }
        if (hit(mouseX, mouseY, px + panelW - 116, footY, 100, 22)) {
            closeBack();
            return true;
        }

        // Settings rows
        focusedTextSetting = null;
        int listX = px + 16;
        int listY = py + 64;
        int listW = panelW - 32;
        int listH = panelH - 110;
        if (hit(mouseX, mouseY, listX, listY, listW, listH)) {
            List<ModuleSetting> settings = module.getSettings();
            int rowH = 38;
            for (int i = 0; i < settings.size(); i++) {
                ModuleSetting s = settings.get(i);
                int ry = listY + i * rowH - scrollOffset;
                int cx = listX + listW - 156;
                int cy = ry + 6;
                int cw = 146;
                int ch = 21;
                if (hit(mouseX, mouseY, cx, cy, cw, ch)) {
                    handleSettingClick(s, mouseX, cx, cw);
                    return true;
                }
            }
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    private void handleSettingClick(ModuleSetting s, double mouseX, int cx, int cw) {
        switch (s.getType()) {
            case BOOLEAN -> {
                s.setValue(!s.asBool());
                VortexConfig.getInstance().saveModules();
            }
            case INT, DOUBLE -> {
                activeSlider = s;
                activeSliderX = cx;
                activeSliderW = cw;
                updateSliderValue(mouseX);
            }
            case COLOR -> {
                int sw = 15, gap = 3;
                for (int i = 0; i < COLOR_SWATCHES.length; i++) {
                    int sx = cx + i * (sw + gap);
                    if (mouseX >= sx && mouseX <= sx + sw) {
                        s.setValue(COLOR_SWATCHES[i]);
                        VortexConfig.getInstance().saveModules();
                        break;
                    }
                }
            }
            case CHOICE -> {
                s.cycleChoice();
                VortexConfig.getInstance().saveModules();
            }
            case STRING -> focusedTextSetting = s;
            case KEYBIND -> listeningKeySetting = s;
        }
    }

    private void updateSliderValue(double mouseX) {
        if (activeSlider == null) return;
        double norm = Math.max(0.0, Math.min(1.0, (mouseX - activeSliderX) / (double) activeSliderW));
        double raw = activeSlider.getMin() + norm * (activeSlider.getMax() - activeSlider.getMin());
        if (activeSlider.getType() == SettingType.INT) {
            activeSlider.setValue((int) Math.round(raw));
        } else {
            double step = Math.max(0.05, activeSlider.getStep());
            double stepped = Math.round(raw / step) * step;
            activeSlider.setValue(stepped);
        }
    }

    @Override
    public boolean mouseDragged(double mouseX, double mouseY, int button, double dragX, double dragY) {
        if (activeSlider != null) {
            updateSliderValue(mouseX);
            return true;
        }
        return super.mouseDragged(mouseX, mouseY, button, dragX, dragY);
    }

    @Override
    public boolean mouseReleased(double mouseX, double mouseY, int button) {
        if (activeSlider != null) {
            activeSlider = null;
            VortexConfig.getInstance().saveModules();
            return true;
        }
        return super.mouseReleased(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        int maxScroll = Math.max(0, module.getSettings().size() * 38 - 180);
        scrollOffset = Math.max(0, Math.min(maxScroll, scrollOffset - (int) (scrollY * 18)));
        return true;
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (listeningKeySetting != null) {
            if (keyCode != GLFW.GLFW_KEY_ESCAPE) {
                listeningKeySetting.setValue(keyCode);
                VortexConfig.getInstance().saveModules();
            }
            listeningKeySetting = null;
            return true;
        }
        if (focusedTextSetting != null) {
            if (keyCode == GLFW.GLFW_KEY_BACKSPACE) {
                String cur = focusedTextSetting.asString();
                if (!cur.isEmpty()) focusedTextSetting.setValue(cur.substring(0, cur.length() - 1));
                VortexConfig.getInstance().saveModules();
                return true;
            }
            if (keyCode == GLFW.GLFW_KEY_ENTER || keyCode == GLFW.GLFW_KEY_ESCAPE) {
                focusedTextSetting = null;
                return true;
            }
        }
        if (keyCode == GLFW.GLFW_KEY_ESCAPE) {
            closeBack();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    @Override
    public boolean charTyped(char codePoint, int modifiers) {
        if (focusedTextSetting != null && codePoint >= 32 && codePoint < 127) {
            focusedTextSetting.setValue(focusedTextSetting.asString() + codePoint);
            VortexConfig.getInstance().saveModules();
            return true;
        }
        return super.charTyped(codePoint, modifiers);
    }

    private void closeBack() {
        VortexConfig.getInstance().saveAll();
        this.minecraft.setScreen(parent);
    }

    private static boolean hit(double mx, double my, int x, int y, int w, int h) {
        return mx >= x && mx <= x + w && my >= y && my <= y + h;
    }
}
