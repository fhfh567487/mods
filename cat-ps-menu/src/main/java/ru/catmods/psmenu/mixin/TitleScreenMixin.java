package ru.catmods.psmenu.mixin;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.TitleScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import ru.catmods.psmenu.screen.CatHomeScreen;

@Mixin(TitleScreen.class)
public abstract class TitleScreenMixin {
    @Inject(method = "init", at = @At("HEAD"), cancellable = true)
    private void catpsmenu$replaceVanillaTitleScreen(CallbackInfo ci) {
        MinecraftClient.getInstance().setScreen(new CatHomeScreen());
        ci.cancel();
    }
}
