package com.vortex.client.mixin;

import com.vortex.client.ModuleManager;
import com.vortex.client.modules.impl.BossBarModule;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.BossHealthOverlay;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Supports toggling vanilla Boss Bar overlay visibility cleanly.
 */
@Mixin(BossHealthOverlay.class)
public class BossHealthOverlayMixin {
    @Inject(method = "render", at = @At("HEAD"), cancellable = true)
    private void vortex$onBossRender(GuiGraphics guiGraphics, CallbackInfo ci) {
        BossBarModule mod = ModuleManager.getInstance().get(BossBarModule.class);
        if (mod != null && mod.shouldHideVanillaBossBar()) {
            ci.cancel();
        }
    }
}
