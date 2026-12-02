package com.vortex.client;

import com.vortex.client.modules.impl.AutoTextModule;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.message.v1.ClientReceiveMessageEvents;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.rendering.v1.HudRenderCallback;
import net.fabricmc.fabric.api.resource.ResourceManagerHelper;
import net.fabricmc.fabric.api.resource.SimpleSynchronousResourceReloadListener;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.packs.PackType;
import net.minecraft.server.packs.resources.ResourceManager;

/**
 * Main Fabric client entrypoint for VORTEX F1 Mod Menu (ID: vortex_f1).
 */
public class VortexClient implements ClientModInitializer {
    public static final String MOD_ID = "vortex_f1";

    @Override
    public void onInitializeClient() {
        VortexDebugInfo.logInfo("Init", "Initializing VORTEX F1 Mod Menu v1.0.0 for MC " + VortexDebugInfo.getMinecraftVersion());

        // 1. Load persisted configuration from .minecraft/config/vortex/
        VortexConfig.getInstance().loadAll();

        // 2. Register HUD overlay rendering
        HudRenderCallback.EVENT.register(HudRenderer::renderInGameHud);

        // 3. Client tick for active modules
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            if (client.player != null) {
                ModuleManager.getInstance().tick(client);
            }
        });

        // 4. Legitimate client-side Auto Text (Hypixel GG) listener
        ClientReceiveMessageEvents.GAME.register((message, overlay) -> {
            if (!overlay && message != null) {
                AutoTextModule autoText = ModuleManager.getInstance().get(AutoTextModule.class);
                if (autoText != null) {
                    autoText.onChatMessage(net.minecraft.client.Minecraft.getInstance(), message.getString());
                }
            }
        });

        // 5. Handle world join / server switch / disconnect persistence
        ClientPlayConnectionEvents.JOIN.register((handler, sender, client) -> {
            VortexDebugInfo.logInfo("World", "Joined game session — VORTEX F1 ready");
        });
        ClientPlayConnectionEvents.DISCONNECT.register((handler, client) -> {
            VortexConfig.getInstance().saveAll();
        });

        // 6. Resource reload listener
        ResourceManagerHelper.get(PackType.CLIENT_RESOURCES).registerReloadListener(new SimpleSynchronousResourceReloadListener() {
            @Override
            public ResourceLocation getFabricId() {
                return ResourceLocation.fromNamespaceAndPath(MOD_ID, "config_reload");
            }

            @Override
            public void onResourceManagerReload(ResourceManager manager) {
                VortexConfig.getInstance().loadAll();
            }
        });

        // 7. Save cleanly on Minecraft shutdown
        ClientLifecycleEvents.CLIENT_STOPPING.register(client -> {
            VortexConfig.getInstance().saveAll();
        });
    }
}
