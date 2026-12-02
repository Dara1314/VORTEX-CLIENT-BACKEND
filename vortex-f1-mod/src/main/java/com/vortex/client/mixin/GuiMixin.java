package com.vortex.client.mixin;

import com.vortex.client.ModuleManager;
import com.vortex.client.modules.impl.AttackIndicatorModule;
import com.vortex.client.modules.impl.CrosshairModule;
import com.vortex.client.modules.impl.ScoreboardModule;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.scores.Objective;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Integrates custom Crosshair suppression, Attack Indicator suppression, and Scoreboard visibility cleanly.
 */
@Mixin(Gui.class)
public class GuiMixin {
    @Inject(method = "renderCrosshair", at = @At("HEAD"), cancellable = true)
    private void vortex$onRenderCrosshair(GuiGraphics guiGraphics, DeltaTracker deltaTracker, CallbackInfo ci) {
        CrosshairModule crosshair = ModuleManager.getInstance().get(CrosshairModule.class);
        AttackIndicatorModule atk = ModuleManager.getInstance().get(AttackIndicatorModule.class);
        if ((crosshair != null && crosshair.isEnabled()) || (atk != null && atk.shouldHideVanilla())) {
            ci.cancel();
        }
    }

    @Inject(method = "displayScoreboardSidebar", at = @At("HEAD"), cancellable = true)
    private void vortex$onDisplayScoreboard(GuiGraphics guiGraphics, Objective objective, CallbackInfo ci) {
        ScoreboardModule sb = ModuleManager.getInstance().get(ScoreboardModule.class);
        if (sb != null && sb.shouldHideScoreboard()) {
            ci.cancel();
        }
    }
}
