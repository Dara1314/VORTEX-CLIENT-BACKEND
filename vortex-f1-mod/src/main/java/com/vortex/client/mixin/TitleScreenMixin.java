package com.vortex.client.mixin;

import com.vortex.client.VortexPauseScreen;
import com.vortex.client.VortexTitleScreen;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.TitleScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * Replaces vanilla TitleScreen and PauseScreen with VORTEX-styled screens seamlessly.
 */
@Mixin(Minecraft.class)
public class TitleScreenMixin {
    @ModifyVariable(method = "setScreen", at = @At("HEAD"), argsOnly = true)
    private Screen vortex$replaceTitleScreen(Screen screen) {
        if (screen instanceof TitleScreen && !(screen instanceof VortexTitleScreen)) {
            return new VortexTitleScreen();
        }
        if (screen instanceof PauseScreen && !(screen instanceof VortexPauseScreen)) {
            return new VortexPauseScreen(true);
        }
        return screen;
    }
}
