package com.vortex.client.mixin;

import net.minecraft.ChatFormatting;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Adds the [VORTEX CLIENT] tag to the local player's display name / nametag in-game.
 */
@Mixin(Player.class)
public class PlayerMixin {
    @Inject(method = "getDisplayName", at = @At("RETURN"), cancellable = true)
    private void vortex$addClientTag(CallbackInfoReturnable<Component> cir) {
        Minecraft mc = Minecraft.getInstance();
        if (mc != null && (Object) this == mc.player) {
            Component orig = cir.getReturnValue();
            if (orig != null && !orig.getString().contains("VORTEX CLIENT")) {
                MutableComponent tag = Component.literal("[VORTEX CLIENT] ")
                    .withStyle(ChatFormatting.LIGHT_PURPLE, ChatFormatting.BOLD);
                cir.setReturnValue(tag.append(orig));
            }
        }
    }
}
