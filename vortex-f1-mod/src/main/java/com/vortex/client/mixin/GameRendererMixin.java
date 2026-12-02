package com.vortex.client.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.vortex.client.ModuleManager;
import com.vortex.client.modules.impl.CameraModule;
import com.vortex.client.modules.impl.ZoomModule;
import net.minecraft.client.Camera;
import net.minecraft.client.renderer.GameRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Handles smooth optical Zoom FOV scaling and Camera hurt-shake scaling.
 */
@Mixin(GameRenderer.class)
public class GameRendererMixin {
    @Inject(method = "getFov", at = @At("RETURN"), cancellable = true)
    private void vortex$applyZoomFov(Camera camera, float partialTick, boolean useFovSetting, CallbackInfoReturnable<Float> cir) {
        ZoomModule zoom = ModuleManager.getInstance().get(ZoomModule.class);
        if (zoom != null) {
            double mult = zoom.computeFovMultiplier();
            if (Math.abs(mult - 1.0) > 0.002) {
                cir.setReturnValue((float) (cir.getReturnValue() * mult));
            }
        }
    }

    @Inject(method = "bobHurt", at = @At("HEAD"), cancellable = true)
    private void vortex$scaleHurtCam(PoseStack poseStack, float partialTick, CallbackInfo ci) {
        CameraModule cam = ModuleManager.getInstance().get(CameraModule.class);
        if (cam != null && cam.getHurtTiltMultiplier() <= 0.02f) {
            ci.cancel();
        }
    }
}
