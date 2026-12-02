package com.vortex.client;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.platform.NativeImage;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.resources.ResourceLocation;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Loads the equipped custom VORTEX skin PNG from .minecraft/skins/equipped_skin.png
 * or config/vortex-cosmetics.json (localSkinPath) into a DynamicTexture for in-game rendering.
 */
public final class VortexSkinLoader {
    private static final ResourceLocation VORTEX_SKIN_LOC = ResourceLocation.fromNamespaceAndPath("vortex_f1", "textures/vortex_equipped_skin.png");
    private static long lastCheckMs = 0L;
    private static long lastFileMtime = -1L;
    private static boolean skinActive = false;

    private VortexSkinLoader() {}

    public static ResourceLocation getActiveSkinTexture() {
        long now = System.currentTimeMillis();
        if (now - lastCheckMs > 1500L) {
            lastCheckMs = now;
            refreshIfNeeded();
        }
        return skinActive ? VORTEX_SKIN_LOC : null;
    }

    private static void refreshIfNeeded() {
        try {
            Minecraft mc = Minecraft.getInstance();
            if (mc == null) return;
            Path gameDir = mc.gameDirectory.toPath();

            Path skinPath = gameDir.resolve("skins").resolve("equipped_skin.png");
            Path cfgFile = gameDir.resolve("config").resolve("vortex-cosmetics.json");
            if (Files.exists(cfgFile)) {
                String raw = Files.readString(cfgFile, StandardCharsets.UTF_8);
                JsonObject obj = JsonParser.parseString(raw).getAsJsonObject();
                if (obj.has("localSkinPath") && !obj.get("localSkinPath").isJsonNull()) {
                    String lp = obj.get("localSkinPath").getAsString();
                    if (lp != null && !lp.isBlank() && Files.exists(Path.of(lp))) {
                        skinPath = Path.of(lp);
                    }
                }
            }

            if (!Files.exists(skinPath)) {
                skinActive = false;
                return;
            }

            long mtime = Files.getLastModifiedTime(skinPath).toMillis();
            if (mtime != lastFileMtime || !skinActive) {
                try (InputStream in = Files.newInputStream(skinPath)) {
                    NativeImage img = NativeImage.read(in);
                    DynamicTexture dyn = new DynamicTexture(img);
                    mc.getTextureManager().register(VORTEX_SKIN_LOC, dyn);
                    lastFileMtime = mtime;
                    skinActive = true;
                }
            }
        } catch (Throwable t) {
            skinActive = false;
        }
    }
}
