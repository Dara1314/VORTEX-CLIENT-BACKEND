package com.vortex.client.mixin;

import com.vortex.client.KeyHandler;
import com.vortex.client.ModuleManager;
import com.vortex.client.modules.impl.ZoomModule;
import net.minecraft.client.Minecraft;
import net.minecraft.client.MouseHandler;
import org.lwjgl.glfw.GLFW;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Tracks real-time Left & Right mouse clicks for CPS Counter and scroll wheel zoom adjustment.
 */
@Mixin(MouseHandler.class)
public class MouseHandlerMixin {
    @Shadow @Final private Minecraft minecraft;

    @Inject(method = "onPress", at = @At("HEAD"))
    private void vortex$onMouseButton(long window, int button, int action, int modifiers, CallbackInfo ci) {
        if (window == this.minecraft.getWindow().getWindow() && action == GLFW.GLFW_PRESS && this.minecraft.screen == null) {
            if (button == GLFW.GLFW_MOUSE_BUTTON_LEFT) {
                KeyHandler.recordLeftClick();
            } else if (button == GLFW.GLFW_MOUSE_BUTTON_RIGHT) {
                KeyHandler.recordRightClick();
            }
        }
    }

    @Inject(method = "onScroll", at = @At("HEAD"), cancellable = true)
    private void vortex$onScroll(long window, double xOffset, double yOffset, CallbackInfo ci) {
        if (window == this.minecraft.getWindow().getWindow() && this.minecraft.screen == null) {
            ZoomModule zoom = ModuleManager.getInstance().get(ZoomModule.class);
            if (zoom != null && zoom.isZooming() && zoom.scrollAdjust.asBool()) {
                zoom.adjustScroll(yOffset);
                ci.cancel();
            }
        }
    }
}
