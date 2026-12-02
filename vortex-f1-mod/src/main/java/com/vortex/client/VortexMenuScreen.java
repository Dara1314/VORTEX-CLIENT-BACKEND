package com.vortex.client;

import com.vortex.client.modules.Category;
import com.vortex.client.modules.VortexModule;
import com.vortex.client.profiles.ProfileManager;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

import java.util.List;

/**
 * Main in-game F1 VORTEX Client Mod Menu recreating the dark translucent red/green rounded UI.
 * Does NOT pause multiplayer gameplay; leaves Minecraft world visible behind the menu.
 */
public class VortexMenuScreen extends Screen {
    private Category selectedCategory = Category.ALL;
    private String searchQuery = "";
    private boolean searchFocused = false;
    private int scrollOffset = 0;

    // Settings / Profile interactive inputs
    private boolean listeningMenuKey = false;
    private String profileNameInput = "";
    private boolean profileInputFocused = false;
    private String renamingTarget = null;
    private String statusBanner = null;
    private long statusBannerUntil = 0L;

    private final long openedAtMs = System.currentTimeMillis();

    public VortexMenuScreen() {
        super(Component.literal("VORTEX Client Mod Menu"));
    }

    @Override
    public boolean isPauseScreen() {
        return false; // Never pause singleplayer/multiplayer world behind menu
    }

    @Override
    public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        if (VortexConfig.getInstance().isShowBackgroundBlurTint()) {
            g.fill(0, 0, this.width, this.height, 0x4805040A);
        }
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        this.renderBackground(g, mouseX, mouseY, partialTick);

        float anim = VortexConfig.getInstance().isSmoothAnimations()
            ? Math.min(1.0f, (System.currentTimeMillis() - openedAtMs) / 140.0f)
            : 1.0f;
        float scale = 0.94f + 0.06f * anim;

        int panelW = Math.min(556, this.width - 28);
        int panelH = Math.min(344, this.height - 26);
        int px = (this.width - panelW) / 2;
        int py = (this.height - panelH) / 2;

        g.pose().pushPose();
        g.pose().translate(this.width / 2f, this.height / 2f, 0);
        g.pose().scale(scale, scale, 1.0f);
        g.pose().translate(-this.width / 2f, -this.height / 2f, 0);

        // Outer neon purple/red rim glow + dark translucent surface matching reference image
        RenderHelper.drawRoundedRect(g, px - 2, py - 2, panelW + 4, panelH + 4, 14, 0x44A855F7);
        RenderHelper.drawRoundedRect(g, px, py, panelW, panelH, 12, 0xDF100D18);
        RenderHelper.drawRoundedBorder(g, px, py, panelW, panelH, 12, 0xBB9333EA);

        // --- TOP HEADER BAR ---
        drawVortexHeader(g, px, py, panelW, mouseX, mouseY);

        // --- CATEGORY TABS & SEARCH BAR ---
        drawCategoryAndSearchBar(g, px, py, panelW, mouseX, mouseY);

        // --- MAIN VIEW AREA ---
        int bodyX = px + 14;
        int bodyY = py + 76;
        int bodyW = panelW - 28;
        int bodyH = panelH - 96;

        if (selectedCategory == Category.SETTINGS) {
            drawSettingsAndDebugView(g, bodyX, bodyY, bodyW, bodyH, mouseX, mouseY);
        } else if (selectedCategory == Category.PROFILES) {
            drawProfilesView(g, bodyX, bodyY, bodyW, bodyH, mouseX, mouseY);
        } else {
            drawModuleGrid(g, bodyX, bodyY, bodyW, bodyH, mouseX, mouseY);
        }

        // Bottom subtle version footer matching reference
        String footer = "Vortex " + VortexDebugInfo.getMinecraftVersion() + " (" + VortexDebugInfo.getVortexModVersion() + ")  •  Shortcut: " + KeyHandler.getKeyName(VortexConfig.getInstance().getMenuKeyCode());
        RenderHelper.drawScaledText(g, this.font, footer, px + 16, py + panelH - 13, 0.72f, 0xFF64748B, false);

        if (statusBanner != null && System.currentTimeMillis() < statusBannerUntil) {
            RenderHelper.drawScaledText(g, this.font, statusBanner, px + panelW - this.font.width(statusBanner) * 0.78f - 16, py + panelH - 13, 0.78f, 0xFF4ADE80, false);
        }

        g.pose().popPose();
    }

    private void drawVortexHeader(GuiGraphics g, int px, int py, int panelW, int mouseX, int mouseY) {
        // Vortex Logo Mark (crimson/purple triangle chevron)
        int lx = px + 18;
        int ly = py + 15;
        RenderHelper.drawRoundedRect(g, lx, ly, 14, 14, 4, 0xFF9333EA);
        g.fill(lx + 4, ly + 4, lx + 10, ly + 10, 0xFFFFFFFF);

        // Brand text: VORTEX CLIENT + red MOD MENU pill
        g.drawString(this.font, "VORTEX", px + 38, py + 18, 0xFFFFFFFF, true);
        int vw = this.font.width("VORTEX");
        g.drawString(this.font, "CLIENT", px + 42 + vw, py + 18, 0xFF94A3B8, false);
        int pillX = px + 48 + vw + this.font.width("CLIENT");
        RenderHelper.drawRoundedRect(g, pillX, py + 13, 66, 17, 5, 0xFFE11D48);
        RenderHelper.drawScaledText(g, this.font, "MOD MENU", pillX + 9, py + 18, 0.85f, 0xFFFFFFFF, true);

        // Top-right 4 quick icon buttons: Profiles, HUD Editor, Settings, Close [X]
        int btnSize = 20;
        int gap = 5;
        int rightStart = px + panelW - 14 - (btnSize * 4 + gap * 3);
        int by = py + 12;

        drawTopIconBtn(g, rightStart, by, btnSize, "P", selectedCategory == Category.PROFILES, mouseX, mouseY);
        drawTopIconBtn(g, rightStart + (btnSize + gap), by, btnSize, "HUD", false, mouseX, mouseY);
        drawTopIconBtn(g, rightStart + (btnSize + gap) * 2, by, btnSize, "CFG", selectedCategory == Category.SETTINGS, mouseX, mouseY);
        drawTopIconBtn(g, rightStart + (btnSize + gap) * 3, by, btnSize, "X", false, mouseX, mouseY);
    }

    private void drawTopIconBtn(GuiGraphics g, int x, int y, int sz, String label, boolean active, int mx, int my) {
        boolean hov = hit(mx, my, x, y, sz, sz);
        int bg = active ? 0xFFE11D48 : (hov ? 0xFF332D47 : 0xFF1E1B2B);
        RenderHelper.drawRoundedRect(g, x, y, sz, sz, 5, bg);
        RenderHelper.drawRoundedBorder(g, x, y, sz, sz, 5, active ? 0xFFFDA4AF : 0x44FFFFFF);
        if (label.length() > 1) {
            float sc = 0.65f;
            int w = Math.round(this.font.width(label) * sc);
            RenderHelper.drawScaledText(g, this.font, label, x + (sz - w) / 2f, y + 7, sc, 0xFFFFFFFF, false);
        } else {
            g.drawCenteredString(this.font, label, x + sz / 2, y + 6, 0xFFFFFFFF);
        }
    }

    private void drawCategoryAndSearchBar(GuiGraphics g, int px, int py, int panelW, int mouseX, int mouseY) {
        int cy = py + 44;
        int cx = px + 14;
        Category[] cats = Category.values();
        for (Category c : cats) {
            String lbl = c.getLabel();
            int cw = this.font.width(lbl) + 14;
            boolean active = selectedCategory == c;
            boolean hov = hit(mouseX, mouseY, cx, cy, cw, 20);
            if (active) {
                RenderHelper.drawRoundedRect(g, cx, cy, cw, 20, 6, 0xFFE11D48);
                RenderHelper.drawRoundedBorder(g, cx, cy, cw, 20, 6, 0xFFFDA4AF);
            } else if (hov) {
                RenderHelper.drawRoundedRect(g, cx, cy, cw, 20, 6, 0xFF232033);
            }
            g.drawString(this.font, lbl, cx + 7, cy + 6, active ? 0xFFFFFFFF : 0xFF94A3B8, active);
            cx += cw + 3;
        }

        // Search Bar on right side of category strip
        int searchW = Math.max(84, (px + panelW - 14) - cx - 4);
        int sx = px + panelW - 14 - searchW;
        RenderHelper.drawRoundedRect(g, sx, cy, searchW, 20, 6, 0xFF0A0910);
        RenderHelper.drawRoundedBorder(g, sx, cy, searchW, 20, 6, searchFocused ? 0xFFE11D48 : 0x44A855F7);
        String disp = searchQuery.isEmpty() && !searchFocused ? "Search..." : (searchQuery + (searchFocused ? "_" : ""));
        if (this.font.width(disp) > searchW - 12 && disp.length() > 4) {
            disp = disp.substring(disp.length() - Math.max(4, (searchW - 16) / 6));
        }
        g.drawString(this.font, disp, sx + 7, cy + 6, searchQuery.isEmpty() && !searchFocused ? 0xFF64748B : 0xFFFFFFFF, false);
    }

    private void drawModuleGrid(GuiGraphics g, int bx, int by, int bw, int bh, int mouseX, int mouseY) {
        List<VortexModule> list = ModuleManager.getInstance().query(selectedCategory, searchQuery);
        if (list.isEmpty()) {
            g.drawCenteredString(this.font, "No modules match your search filter.", bx + bw / 2, by + 60, 0xFF94A3B8);
            return;
        }

        int cols = bw >= 420 ? 4 : 3;
        int gap = 8;
        int cardW = (bw - gap * (cols - 1)) / cols;
        int cardH = 74;

        g.enableScissor(bx, by, bx + bw, by + bh);
        for (int i = 0; i < list.size(); i++) {
            VortexModule m = list.get(i);
            int col = i % cols;
            int row = i / cols;
            int x = bx + col * (cardW + gap);
            int y = by + row * (cardH + gap) - scrollOffset;
            if (y + cardH < by || y > by + bh) continue;

            boolean enabled = m.isEnabled();
            boolean cardHover = hit(mouseX, mouseY, x, y, cardW, cardH);

            RenderHelper.drawRoundedRect(g, x, y, cardW, cardH, 8, cardHover ? 0xDD1C192A : 0xCC14121F);
            int borderCol = enabled ? 0x6622C55E : (cardHover ? 0x88EC4899 : 0x33A855F7);
            RenderHelper.drawRoundedBorder(g, x, y, cardW, cardH, 8, borderCol);

            // Top-right Gear Button
            int gx = x + cardW - 18;
            int gy = y + 5;
            boolean gearHov = hit(mouseX, mouseY, gx - 2, gy - 2, 15, 15);
            RenderHelper.drawScaledText(g, this.font, "*", gx + 3, gy + 2, 1.15f, gearHov ? 0xFFFFFFFF : 0xFF94A3B8, false);

            // Module Vector Icon
            RenderHelper.drawModuleIcon(g, m.getIconKey(), x + cardW / 2, y + 23, enabled ? 0xFFFFFFFF : 0xFFCBD5E1);

            // Module Name
            String mName = m.getName();
            int nw = this.font.width(mName);
            float nScale = nw > cardW - 12 ? Math.max(0.72f, (float) (cardW - 12) / nw) : 0.88f;
            int snw = Math.round(nw * nScale);
            RenderHelper.drawScaledText(g, this.font, mName, x + (cardW - snw) / 2f, y + 39, nScale, 0xFFF8FAFC, true);

            // Bottom Enabled/Disabled Pill matching reference screenshot
            int pillX = x + 8;
            int pillY = y + cardH - 20;
            int pillW = cardW - 16;
            int pillH = 14;
            int pillCol = enabled ? 0xFF22C55E : 0xFF272433;
            RenderHelper.drawRoundedRect(g, pillX, pillY, pillW, pillH, 5, pillCol);
            String stateTxt = enabled ? "Enabled" : "Disabled";
            int stw = this.font.width(stateTxt);
            RenderHelper.drawScaledText(g, this.font, stateTxt, pillX + (pillW - stw * 0.8f) / 2f, pillY + 4, 0.8f, enabled ? 0xFF052E16 : 0xFF94A3B8, false);
        }
        g.disableScissor();
    }

    private void drawSettingsAndDebugView(GuiGraphics g, int bx, int by, int bw, int bh, int mx, int my) {
        int colW = (bw - 10) / 2;

        // Left Card: Global Settings
        RenderHelper.drawRoundedRect(g, bx, by, colW, bh, 8, 0xCC14121F);
        RenderHelper.drawRoundedBorder(g, bx, by, colW, bh, 8, 0x44EF4444);
        g.drawString(this.font, "VORTEX SETTINGS", bx + 12, by + 10, 0xFFFFFFFF, true);

        // 1. Keybind Rebind
        int rowY = by + 32;
        g.drawString(this.font, "Menu Shortcut", bx + 12, rowY + 6, 0xFFCBD5E1, false);
        int keyBtnX = bx + colW - 88;
        RenderHelper.drawRoundedRect(g, keyBtnX, rowY, 76, 20, 5, listeningMenuKey ? 0xFFE11D48 : 0xFF252136);
        String keyLbl = listeningMenuKey ? "Press Key..." : KeyHandler.getKeyName(VortexConfig.getInstance().getMenuKeyCode());
        g.drawCenteredString(this.font, keyLbl, keyBtnX + 38, rowY + 6, 0xFFFFFFFF);

        // 2. Smooth Animations
        rowY += 28;
        boolean animOn = VortexConfig.getInstance().isSmoothAnimations();
        g.drawString(this.font, "Smooth Animations", bx + 12, rowY + 6, 0xFFCBD5E1, false);
        RenderHelper.drawRoundedRect(g, bx + colW - 64, rowY, 52, 20, 5, animOn ? 0xFF22C55E : 0xFF334155);
        g.drawCenteredString(this.font, animOn ? "ON" : "OFF", bx + colW - 38, rowY + 6, animOn ? 0xFF04140A : 0xFFE2E8F0);

        // 3. Tint Overlay
        rowY += 28;
        boolean tintOn = VortexConfig.getInstance().isShowBackgroundBlurTint();
        g.drawString(this.font, "Backdrop Dimming", bx + 12, rowY + 6, 0xFFCBD5E1, false);
        RenderHelper.drawRoundedRect(g, bx + colW - 64, rowY, 52, 20, 5, tintOn ? 0xFF22C55E : 0xFF334155);
        g.drawCenteredString(this.font, tintOn ? "ON" : "OFF", bx + colW - 38, rowY + 6, tintOn ? 0xFF04140A : 0xFFE2E8F0);

        // 4. Open HUD Editor & Reset Buttons
        rowY += 36;
        RenderHelper.drawRoundedRect(g, bx + 12, rowY, colW - 24, 24, 6, 0xFF7C3AED);
        g.drawCenteredString(this.font, "Open Interactive HUD Editor", bx + colW / 2, rowY + 8, 0xFFFFFFFF);

        rowY += 30;
        RenderHelper.drawRoundedRect(g, bx + 12, rowY, colW - 24, 24, 6, 0xFF7F1D1D);
        g.drawCenteredString(this.font, "Reset All Modules & Positions", bx + colW / 2, rowY + 8, 0xFFFFFFFF);

        // Right Card: VORTEX DEBUG System
        int rx = bx + colW + 10;
        RenderHelper.drawRoundedRect(g, rx, by, colW, bh, 8, 0xCC14121F);
        RenderHelper.drawRoundedBorder(g, rx, by, colW, bh, 8, 0x44A855F7);
        g.drawString(this.font, "VORTEX DEBUG", rx + 12, by + 10, 0xFFEC4899, true);

        String[] lines = {
            "MC Version: " + VortexDebugInfo.getMinecraftVersion(),
            "Fabric Loader: " + VortexDebugInfo.getFabricLoaderVersion(),
            "Fabric API: " + VortexDebugInfo.getFabricApiVersion(),
            "Mod Version: " + VortexDebugInfo.getVortexModVersion(),
            "Modules Active: " + ModuleManager.getInstance().countActiveModules() + " / " + ModuleManager.getInstance().getAllModules().size(),
            "Status: " + VortexDebugInfo.getDependencyStatus(),
            "Compat: " + VortexDebugInfo.getCompatibilityStatus(),
            "Config: .../config/vortex",
            "Errors Logged: " + VortexDebugInfo.getErrorLogs().size(),
        };
        int dy = by + 32;
        for (String ln : lines) {
            RenderHelper.drawScaledText(g, this.font, ln, rx + 12, dy, 0.8f, 0xFFE2E8F0, false);
            dy += 16;
        }
    }

    private void drawProfilesView(GuiGraphics g, int bx, int by, int bw, int bh, int mx, int my) {
        RenderHelper.drawRoundedRect(g, bx, by, bw, bh, 8, 0xCC14121F);
        RenderHelper.drawRoundedBorder(g, bx, by, bw, bh, 8, 0x44EF4444);

        g.drawString(this.font, "PROFILES MANAGER", bx + 12, by + 10, 0xFFFFFFFF, true);

        // Create / Rename Input + Create + Save + Export/Import JSON
        int iy = by + 28;
        RenderHelper.drawRoundedRect(g, bx + 12, iy, 175, 20, 5, 0xFF0A0910);
        RenderHelper.drawRoundedBorder(g, bx + 12, iy, 175, 20, 5, profileInputFocused ? 0xFFE11D48 : 0x44A855F7);
        String pDisp = profileNameInput.isEmpty() && !profileInputFocused ? "New / rename profile..." : (profileNameInput + (profileInputFocused ? "_" : ""));
        g.drawString(this.font, pDisp, bx + 18, iy + 6, profileNameInput.isEmpty() && !profileInputFocused ? 0xFF64748B : 0xFFFFFFFF, false);

        RenderHelper.drawRoundedRect(g, bx + 193, iy, 62, 20, 5, 0xFFE11D48);
        g.drawCenteredString(this.font, renamingTarget != null ? "Apply" : "Create", bx + 193 + 31, iy + 6, 0xFFFFFFFF);

        RenderHelper.drawRoundedRect(g, bx + 260, iy, 60, 20, 5, 0xFF22C55E);
        g.drawCenteredString(this.font, "Save", bx + 260 + 30, iy + 6, 0xFF04140A);

        RenderHelper.drawRoundedRect(g, bx + 325, iy, 92, 20, 5, 0xFF252136);
        g.drawCenteredString(this.font, "Export JSON", bx + 325 + 46, iy + 6, 0xFFFFFFFF);

        RenderHelper.drawRoundedRect(g, bx + 422, iy, 92, 20, 5, 0xFF252136);
        g.drawCenteredString(this.font, "Import JSON", bx + 422 + 46, iy + 6, 0xFFFFFFFF);

        // Profile list
        List<String> names = ProfileManager.getInstance().getProfileNames();
        String active = ProfileManager.getInstance().getActiveProfileName();
        String defName = ProfileManager.getInstance().getDefaultProfileName();

        int ly = by + 58;
        int rowH = 28;
        for (int i = 0; i < names.size() && ly + rowH <= by + bh - 8; i++) {
            String pName = names.get(i);
            boolean isActive = pName.equals(active);
            boolean isDef = pName.equals(defName);

            RenderHelper.drawRoundedRect(g, bx + 12, ly, bw - 24, 24, 6, isActive ? 0x5522C55E : 0xAA1B1829);
            RenderHelper.drawRoundedBorder(g, bx + 12, ly, bw - 24, 24, 6, isActive ? 0xFF22C55E : 0x33FFFFFF);

            String label = pName + (isDef ? "  [Default]" : "") + (isActive ? "  (Active)" : "");
            g.drawString(this.font, label, bx + 20, ly + 8, 0xFFFFFFFF, isActive);

            int ax = bx + bw - 236;
            drawMiniTag(g, ax, ly + 3, 52, 18, "Load", 0xFF7C3AED);
            drawMiniTag(g, ax + 56, ly + 3, 52, 18, "Default", 0xFF2563EB);
            drawMiniTag(g, ax + 112, ly + 3, 56, 18, "Rename", 0xFF334155);
            drawMiniTag(g, ax + 172, ly + 3, 52, 18, "Delete", names.size() > 1 ? 0xFF991B1B : 0xFF1E293B);

            ly += rowH;
        }
    }

    private void drawMiniTag(GuiGraphics g, int x, int y, int w, int h, String txt, int bg) {
        RenderHelper.drawRoundedRect(g, x, y, w, h, 4, bg);
        RenderHelper.drawScaledText(g, this.font, txt, x + (w - this.font.width(txt) * 0.8f) / 2f, y + 6, 0.8f, 0xFFFFFFFF, false);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        int panelW = Math.min(556, this.width - 28);
        int panelH = Math.min(344, this.height - 26);
        int px = (this.width - panelW) / 2;
        int py = (this.height - panelH) / 2;

        // Top-right 4 quick icons
        int btnSize = 20, gap = 5;
        int rightStart = px + panelW - 14 - (btnSize * 4 + gap * 3);
        int byTop = py + 12;
        if (hit(mouseX, mouseY, rightStart, byTop, btnSize, btnSize)) {
            selectedCategory = Category.PROFILES;
            scrollOffset = 0;
            return true;
        }
        if (hit(mouseX, mouseY, rightStart + (btnSize + gap), byTop, btnSize, btnSize)) {
            this.minecraft.setScreen(new HudEditorScreen(this));
            return true;
        }
        if (hit(mouseX, mouseY, rightStart + (btnSize + gap) * 2, byTop, btnSize, btnSize)) {
            selectedCategory = Category.SETTINGS;
            scrollOffset = 0;
            return true;
        }
        if (hit(mouseX, mouseY, rightStart + (btnSize + gap) * 3, byTop, btnSize, btnSize)) {
            closeMenu();
            return true;
        }

        // Category strip & Search
        int cy = py + 44;
        int cx = px + 14;
        for (Category c : Category.values()) {
            int cw = this.font.width(c.getLabel()) + 14;
            if (hit(mouseX, mouseY, cx, cy, cw, 20)) {
                selectedCategory = c;
                scrollOffset = 0;
                searchFocused = false;
                profileInputFocused = false;
                return true;
            }
            cx += cw + 3;
        }
        int searchW = Math.max(84, (px + panelW - 14) - cx - 4);
        int sx = px + panelW - 14 - searchW;
        searchFocused = hit(mouseX, mouseY, sx, cy, searchW, 20);
        if (searchFocused) {
            profileInputFocused = false;
            return true;
        }

        int bodyX = px + 14;
        int bodyY = py + 76;
        int bodyW = panelW - 28;
        int bodyH = panelH - 96;

        if (selectedCategory == Category.SETTINGS) {
            int colW = (bodyW - 10) / 2;
            int rowY = bodyY + 32;
            if (hit(mouseX, mouseY, bodyX + colW - 88, rowY, 76, 20)) {
                listeningMenuKey = true;
                return true;
            }
            rowY += 28;
            if (hit(mouseX, mouseY, bodyX + colW - 64, rowY, 52, 20)) {
                VortexConfig.getInstance().setSmoothAnimations(!VortexConfig.getInstance().isSmoothAnimations());
                return true;
            }
            rowY += 28;
            if (hit(mouseX, mouseY, bodyX + colW - 64, rowY, 52, 20)) {
                VortexConfig.getInstance().setShowBackgroundBlurTint(!VortexConfig.getInstance().isShowBackgroundBlurTint());
                return true;
            }
            rowY += 36;
            if (hit(mouseX, mouseY, bodyX + 12, rowY, colW - 24, 24)) {
                this.minecraft.setScreen(new HudEditorScreen(this));
                return true;
            }
            rowY += 30;
            if (hit(mouseX, mouseY, bodyX + 12, rowY, colW - 24, 24)) {
                ModuleManager.getInstance().resetAllModules();
                VortexConfig.getInstance().saveAll();
                showStatus("All modules & HUD positions reset!");
                return true;
            }
            return super.mouseClicked(mouseX, mouseY, button);
        }

        if (selectedCategory == Category.PROFILES) {
            int iy = bodyY + 28;
            profileInputFocused = hit(mouseX, mouseY, bodyX + 12, iy, 175, 20);
            if (profileInputFocused) return true;

            if (hit(mouseX, mouseY, bodyX + 193, iy, 62, 20)) {
                if (!profileNameInput.isBlank()) {
                    if (renamingTarget != null) {
                        ProfileManager.getInstance().renameProfile(renamingTarget, profileNameInput);
                        showStatus("Renamed profile to " + profileNameInput.trim());
                        renamingTarget = null;
                    } else {
                        ProfileManager.getInstance().createProfile(profileNameInput);
                        showStatus("Created profile: " + profileNameInput.trim());
                    }
                    profileNameInput = "";
                }
                return true;
            }
            if (hit(mouseX, mouseY, bodyX + 260, iy, 60, 20)) {
                ProfileManager.getInstance().saveActiveProfile();
                showStatus("Saved active profile!");
                return true;
            }
            if (hit(mouseX, mouseY, bodyX + 325, iy, 92, 20)) {
                String json = ProfileManager.getInstance().exportActiveProfileJson();
                this.minecraft.keyboardHandler.setClipboard(json);
                showStatus("Profile JSON copied to clipboard!");
                return true;
            }
            if (hit(mouseX, mouseY, bodyX + 422, iy, 92, 20)) {
                String clip = this.minecraft.keyboardHandler.getClipboard();
                boolean ok = ProfileManager.getInstance().importProfileJson(clip, "Imported-" + System.currentTimeMillis() % 1000);
                showStatus(ok ? "Imported profile from clipboard!" : "Clipboard does not contain valid profile JSON");
                return true;
            }

            List<String> names = ProfileManager.getInstance().getProfileNames();
            int ly = bodyY + 58;
            for (int i = 0; i < names.size() && ly + 28 <= bodyY + bodyH - 8; i++) {
                String pName = names.get(i);
                int ax = bodyX + bodyW - 236;
                if (hit(mouseX, mouseY, ax, ly + 3, 52, 18)) {
                    ProfileManager.getInstance().applyProfile(pName);
                    showStatus("Loaded profile: " + pName);
                    return true;
                }
                if (hit(mouseX, mouseY, ax + 56, ly + 3, 52, 18)) {
                    ProfileManager.getInstance().setDefaultProfile(pName);
                    showStatus("Default profile: " + pName);
                    return true;
                }
                if (hit(mouseX, mouseY, ax + 112, ly + 3, 56, 18)) {
                    renamingTarget = pName;
                    profileNameInput = pName;
                    profileInputFocused = true;
                    return true;
                }
                if (hit(mouseX, mouseY, ax + 172, ly + 3, 52, 18)) {
                    if (ProfileManager.getInstance().deleteProfile(pName)) {
                        showStatus("Deleted profile: " + pName);
                    }
                    return true;
                }
                ly += 28;
            }
            return super.mouseClicked(mouseX, mouseY, button);
        }

        // Module Cards click
        if (hit(mouseX, mouseY, bodyX, bodyY, bodyW, bodyH)) {
            List<VortexModule> list = ModuleManager.getInstance().query(selectedCategory, searchQuery);
            int cols = bodyW >= 420 ? 4 : 3;
            int cardGap = 8;
            int cardW = (bodyW - cardGap * (cols - 1)) / cols;
            int cardH = 74;

            for (int i = 0; i < list.size(); i++) {
                VortexModule m = list.get(i);
                int col = i % cols;
                int row = i / cols;
                int x = bodyX + col * (cardW + cardGap);
                int y = bodyY + row * (cardH + cardGap) - scrollOffset;
                if (y + cardH < bodyY || y > bodyY + bodyH) continue;

                // Top-right gear opens per-module settings screen
                if (hit(mouseX, mouseY, x + cardW - 22, y + 2, 20, 20)) {
                    this.minecraft.setScreen(new ModuleSettingsScreen(this, m));
                    return true;
                }
                if (hit(mouseX, mouseY, x, y, cardW, cardH)) {
                    if (button == 1) {
                        this.minecraft.setScreen(new ModuleSettingsScreen(this, m));
                    } else {
                        m.toggle();
                        VortexConfig.getInstance().saveModules();
                    }
                    return true;
                }
            }
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double scrollX, double scrollY) {
        List<VortexModule> list = ModuleManager.getInstance().query(selectedCategory, searchQuery);
        int rows = (int) Math.ceil(list.size() / 4.0);
        int maxScroll = Math.max(0, rows * 82 - 220);
        scrollOffset = Math.max(0, Math.min(maxScroll, scrollOffset - (int) (scrollY * 22)));
        return true;
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (listeningMenuKey) {
            if (keyCode != GLFW.GLFW_KEY_ESCAPE) {
                VortexConfig.getInstance().setMenuKeyCode(keyCode);
                showStatus("Shortcut set to " + KeyHandler.getKeyName(keyCode));
            }
            listeningMenuKey = false;
            return true;
        }
        if (searchFocused) {
            if (keyCode == GLFW.GLFW_KEY_BACKSPACE && !searchQuery.isEmpty()) {
                searchQuery = searchQuery.substring(0, searchQuery.length() - 1);
                scrollOffset = 0;
                return true;
            }
            if (keyCode == GLFW.GLFW_KEY_ESCAPE || keyCode == GLFW.GLFW_KEY_ENTER) {
                searchFocused = false;
                if (keyCode == GLFW.GLFW_KEY_ESCAPE) closeMenu();
                return true;
            }
        }
        if (profileInputFocused) {
            if (keyCode == GLFW.GLFW_KEY_BACKSPACE && !profileNameInput.isEmpty()) {
                profileNameInput = profileNameInput.substring(0, profileNameInput.length() - 1);
                return true;
            }
            if (keyCode == GLFW.GLFW_KEY_ESCAPE) {
                profileInputFocused = false;
                return true;
            }
        }
        if (keyCode == GLFW.GLFW_KEY_ESCAPE) {
            closeMenu();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    @Override
    public boolean charTyped(char codePoint, int modifiers) {
        if (searchFocused && codePoint >= 32 && codePoint < 127) {
            searchQuery += codePoint;
            scrollOffset = 0;
            return true;
        }
        if (profileInputFocused && codePoint >= 32 && codePoint < 127 && profileNameInput.length() < 24) {
            profileNameInput += codePoint;
            return true;
        }
        return super.charTyped(codePoint, modifiers);
    }

    private void closeMenu() {
        VortexConfig.getInstance().saveAll();
        this.minecraft.setScreen(null);
    }

    private void showStatus(String msg) {
        this.statusBanner = msg;
        this.statusBannerUntil = System.currentTimeMillis() + 3000L;
    }

    private static boolean hit(double mx, double my, int x, int y, int w, int h) {
        return mx >= x && mx <= x + w && my >= y && my <= y + h;
    }
}
