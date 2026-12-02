package com.vortex.client.mixin;

import com.vortex.client.VortexCapeLoader;
import com.vortex.client.VortexSkinLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.resources.PlayerSkin;
import net.minecraft.resources.ResourceLocation;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Injects the equipped VORTEX cape texture into the local player's PlayerSkin
 * so it renders in third-person (F5), inventory preview, and Elytra.
 */
@Mixin(AbstractClientPlayer.class)
public class AbstractClientPlayerMixin {
    @Inject(method = "getSkin", at = @At("RETURN"), cancellable = true)
    private void vortex$injectEquippedCape(CallbackInfoReturnable<PlayerSkin> cir) {
        Minecraft mc = Minecraft.getInstance();
        if (mc != null && (Object) this == mc.player) {
            ResourceLocation capeLoc = VortexCapeLoader.getActiveCapeTexture();
            ResourceLocation skinLoc = VortexSkinLoader.getActiveSkinTexture();
            if (capeLoc != null || skinLoc != null) {
                PlayerSkin orig = cir.getReturnValue();
                cir.setReturnValue(new PlayerSkin(
                    skinLoc != null ? skinLoc : orig.texture(),
                    orig.textureUrl(),
                    capeLoc != null ? capeLoc : orig.capeTexture(),
                    capeLoc != null ? capeLoc : orig.elytraTexture(),
                    orig.model(),
                    orig.secure()
                ));
            }
        }
    }
}
