package com.vortex.client;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import net.minecraft.client.Minecraft;
import net.minecraft.resources.ResourceLocation;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Loads the equipped VORTEX pet from .minecraft/config/vortex-cosmetics.json
 * and maps it to the bundled pet texture ResourceLocation.
 */
public final class VortexPetLoader {
    private static long lastCheckMs = 0L;
    private static ResourceLocation cachedPetLoc = null;

    private VortexPetLoader() {}

    public static ResourceLocation getActivePetTexture() {
        long now = System.currentTimeMillis();
        if (now - lastCheckMs > 1500L) {
            lastCheckMs = now;
            refreshIfNeeded();
        }
        return cachedPetLoc;
    }

    private static void refreshIfNeeded() {
        try {
            Minecraft mc = Minecraft.getInstance();
            if (mc == null) return;
            Path cfgFile = mc.gameDirectory.toPath().resolve("config").resolve("vortex-cosmetics.json");
            if (!Files.exists(cfgFile)) {
                cachedPetLoc = null;
                return;
            }
            String raw = Files.readString(cfgFile, StandardCharsets.UTF_8);
            JsonObject obj = JsonParser.parseString(raw).getAsJsonObject();
            JsonElement petEl = obj.get("equippedPet");
            if (petEl == null || !petEl.isJsonObject()) {
                cachedPetLoc = null;
                return;
            }
            JsonObject pet = petEl.getAsJsonObject();
            String fileName = null;
            if (pet.has("imageUrl") && !pet.get("imageUrl").isJsonNull()) {
                String imgUrl = pet.get("imageUrl").getAsString();
                int slash = imgUrl.lastIndexOf('/');
                fileName = slash >= 0 ? imgUrl.substring(slash + 1) : imgUrl;
            } else if (pet.has("id") && !pet.get("id").isJsonNull()) {
                String id = pet.get("id").getAsString().replace("prod_", "");
                fileName = id + ".png";
            }
            if (fileName == null || fileName.isBlank()) {
                cachedPetLoc = null;
                return;
            }
            cachedPetLoc = ResourceLocation.fromNamespaceAndPath("vortex_f1", "textures/pets/" + fileName);
        } catch (Throwable t) {
            cachedPetLoc = null;
        }
    }
}
