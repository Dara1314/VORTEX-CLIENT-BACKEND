package com.vortex.client.mixin;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import com.vortex.client.ModuleManager;
import com.vortex.client.modules.impl.BlockOverlayModule;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.core.BlockPos;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyArgs;
import org.spongepowered.asm.mixin.injection.invoke.arg.Args;

/**
 * Recolors targeted block selection outline when Block Overlay module is enabled.
 */
@Mixin(LevelRenderer.class)
public class LevelRendererMixin {
    @ModifyArgs(
        method = "renderHitOutline",
        at = @At(
            value = "INVOKE",
            target = "Lnet/minecraft/client/renderer/ShapeRenderer;renderShape(Lcom/mojang/blaze3d/vertex/PoseStack;Lcom/mojang/blaze3d/vertex/VertexConsumer;Lnet/minecraft/world/phys/shapes/VoxelShape;DDDFI)V"
        ),
        require = 0
    )
    private void vortex$recolorOutline(Args args) {
        BlockOverlayModule mod = ModuleManager.getInstance().get(BlockOverlayModule.class);
        if (mod != null && mod.isEnabled()) {
            int argb = mod.getActiveOutlineColor();
            if (args.size() > 7) {
                args.set(7, argb);
            }
        }
    }
}
