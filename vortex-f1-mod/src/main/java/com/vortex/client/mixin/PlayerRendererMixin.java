package com.vortex.client.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.mojang.math.Axis;
import com.vortex.client.VortexPetLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.LivingEntityRenderer;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;
import net.minecraft.client.renderer.entity.state.LivingEntityRenderState;
import net.minecraft.client.renderer.entity.state.PlayerRenderState;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Renders the equipped VORTEX pet companion floating beside/behind the local player's shoulder.
 */
@Mixin(LivingEntityRenderer.class)
public class PlayerRendererMixin<S extends LivingEntityRenderState> {
    private static final ResourceLocation VORTEX_TAG_ICON = ResourceLocation.fromNamespaceAndPath("vortex_f1", "textures/vortex_icon.png");

    @Inject(method = "render(Lnet/minecraft/client/renderer/entity/state/LivingEntityRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;I)V", at = @At("TAIL"))
    private void vortex$renderEquippedPet(S state, PoseStack poseStack, MultiBufferSource buffer, int packedLight, CallbackInfo ci) {
        if (!((Object) this instanceof PlayerRenderer) || !(state instanceof PlayerRenderState playerState)) {
            return;
        }
        Minecraft mc = Minecraft.getInstance();
        if (mc == null || mc.player == null || playerState.id != mc.player.getId()) {
            return;
        }
        ResourceLocation petLoc = VortexPetLoader.getActivePetTexture();
        if (petLoc == null) {
            return;
        }

        poseStack.pushPose();
        double bob = Math.sin((System.currentTimeMillis() % 4000L) / 4000.0 * Math.PI * 2.0) * 0.06;
        poseStack.translate(0.45, 1.55 + bob, -0.25);
        poseStack.mulPose(mc.getEntityRenderDispatcher().cameraOrientation());
        poseStack.mulPose(Axis.YP.rotationDegrees(180.0f));

        float size = 0.35f;
        Matrix4f mat = poseStack.last().pose();
        VertexConsumer vc = buffer.getBuffer(RenderType.entityCutoutNoCull(petLoc));
        vc.addVertex(mat, -size, -size, 0f).setColor(255, 255, 255, 255).setUv(0f, 1f).setOverlay(OverlayTexture.NO_OVERLAY).setLight(packedLight).setNormal(0f, 0f, 1f);
        vc.addVertex(mat,  size, -size, 0f).setColor(255, 255, 255, 255).setUv(1f, 1f).setOverlay(OverlayTexture.NO_OVERLAY).setLight(packedLight).setNormal(0f, 0f, 1f);
        vc.addVertex(mat,  size,  size, 0f).setColor(255, 255, 255, 255).setUv(1f, 0f).setOverlay(OverlayTexture.NO_OVERLAY).setLight(packedLight).setNormal(0f, 0f, 1f);
        vc.addVertex(mat, -size,  size, 0f).setColor(255, 255, 255, 255).setUv(0f, 0f).setOverlay(OverlayTexture.NO_OVERLAY).setLight(packedLight).setNormal(0f, 0f, 1f);
        poseStack.popPose();
    }
}
