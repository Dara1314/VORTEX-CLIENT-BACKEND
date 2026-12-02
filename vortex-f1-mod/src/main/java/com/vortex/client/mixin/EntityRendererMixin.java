package com.vortex.client.mixin;

import net.minecraft.client.Options;
import net.minecraft.client.renderer.entity.EntityRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

/**
 * Removes the dark background box behind player nametags so [VORTEX CLIENT] tags render cleanly.
 */
@Mixin(EntityRenderer.class)
public class EntityRendererMixin {
    @Redirect(
        method = "renderNameTag",
        at = @At(value = "INVOKE", target = "Lnet/minecraft/client/Options;getBackgroundOpacity(F)F"),
        require = 0
    )
    private float vortex$transparentNameTagBackground(Options options, float defaultOpacity) {
        return 0.0F;
    }
}
