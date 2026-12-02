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
 * Loads the equipped VORTEX cape PNG from .minecraft/config/vortex-cosmetics.json
 * or .minecraft/capes/equipped_cape.png into a DynamicTexture for in-game rendering.
 */
public final class VortexCapeLoader {
    private static final ResourceLocation VORTEX_CAPE_LOC = ResourceLocation.fromNamespaceAndPath("vortex_f1", "textures/vortex_equipped_cape.png");
    private static final ResourceLocation DEFAULT_CAPE_LOC = ResourceLocation.fromNamespaceAndPath("vortex_f1", "textures/default_cape.png");
    private static long lastCheckMs = 0L;
    private static long lastFileMtime = -1L;
    private static boolean capeActive = false;

    private VortexCapeLoader() {}

    public static ResourceLocation getActiveCapeTexture() {
        long now = System.currentTimeMillis();
        if (now - lastCheckMs > 1500L) {
            lastCheckMs = now;
            refreshIfNeeded();
        }
        return capeActive ? VORTEX_CAPE_LOC : DEFAULT_CAPE_LOC;
    }

    private static void refreshIfNeeded() {
        try {
            Minecraft mc = Minecraft.getInstance();
            if (mc == null) return;
            Path gameDir = mc.gameDirectory.toPath();

            boolean enabled = true;
            Path texPath = gameDir.resolve("capes").resolve("equipped_cape.png");

            Path cfgFile = gameDir.resolve("config").resolve("vortex-cosmetics.json");
            if (Files.exists(cfgFile)) {
                String raw = Files.readString(cfgFile, StandardCharsets.UTF_8);
                JsonObject obj = JsonParser.parseString(raw).getAsJsonObject();
                if (obj.has("enabled")) enabled = obj.get("enabled").getAsBoolean();
                if (obj.has("localTexturePath")) {
                    String lp = obj.get("localTexturePath").getAsString();
                    if (lp != null && !lp.isBlank() && Files.exists(Path.of(lp))) {
                        texPath = Path.of(lp);
                    }
                }
            }

            if (!enabled || !Files.exists(texPath)) {
                capeActive = false;
                return;
            }

            long mtime = Files.getLastModifiedTime(texPath).toMillis();
            if (mtime != lastFileMtime || !capeActive) {
                try (InputStream in = Files.newInputStream(texPath)) {
                    NativeImage img = NativeImage.read(in);
                    DynamicTexture dyn = new DynamicTexture(img);
                    mc.getTextureManager().register(VORTEX_CAPE_LOC, dyn);
                    lastFileMtime = mtime;
                    capeActive = true;
                }
            }
        } catch (Throwable t) {
            capeActive = false;
            VortexDebugInfo.logError("CapeLoader", t.getMessage());
        }
    }
}
