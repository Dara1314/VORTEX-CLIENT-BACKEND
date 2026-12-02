package com.vortex.client.mixin;

import com.vortex.client.ModuleManager;
import com.vortex.client.modules.impl.AnimationsModule;
import net.minecraft.client.renderer.ItemInHandRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Keeps held item height steady when Animations -> Reduced Equip Dip is active (purely visual).
 */
@Mixin(ItemInHandRenderer.class)
public class ItemInHandRendererMixin {
    @Shadow private float mainHandHeight;
    @Shadow private float oMainHandHeight;

    @Inject(method = "tick", at = @At("TAIL"))
    private void vortex$onHandTick(CallbackInfo ci) {
        AnimationsModule anim = ModuleManager.getInstance().get(AnimationsModule.class);
        if (anim != null && anim.shouldReduceEquipDip()) {
            this.mainHandHeight = 1.0f;
            this.oMainHandHeight = 1.0f;
        }
    }
}
