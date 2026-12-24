package ru.catmods.psmenu.screen;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;

public final class CatProfilesScreen extends CatMenuScreen {
    public CatProfilesScreen(Screen parent) {
        super(parent, "PLAYER", "Профиль игрока", "PLAYER");
    }

    @Override
    protected void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        String name = MinecraftClient.getInstance().getSession().getUsername();
        String initial = name.isEmpty() ? "?" : name.substring(0, 1).toUpperCase();

        int cardWidth = Math.min(520, width - 64);
        int left = (width - cardWidth) / 2;
        int top = Math.max(165, height / 2 - 105);

        context.fill(left, top, left + cardWidth, top + 164, 0xD4142037);
        context.fill(left, top, left + 5, top + 164, 0xFF4A8DFF);
        context.fill(left + 26, top + 27, left + 104, top + 105, 0xFF315C9A);

        int initialWidth = textRenderer.getWidth(initial);
        context.drawTextWithShadow(textRenderer, Text.literal(initial),
                left + 65 - initialWidth / 2, top + 61, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal(name),
                left + 128, top + 39, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("АКТИВНЫЙ ИГРОК MINECRAFT"),
                left + 128, top + 61, 0xFF9BAAC8);
        context.drawTextWithShadow(textRenderer, Text.literal("Аккаунт используется в текущей игровой сессии."),
                left + 27, top + 125, 0xFFD4DDF0);

        String note1 = "Вход и смена Microsoft-аккаунта выполняются в CAT Launcher.";
        String note2 = "Мод показывает активный профиль Minecraft и не подменяет авторизацию.";
        context.drawTextWithShadow(textRenderer, Text.literal(note1),
                (width - textRenderer.getWidth(note1)) / 2, top + 190, 0xFFB5C5E0);
        context.drawTextWithShadow(textRenderer, Text.literal(note2),
                (width - textRenderer.getWidth(note2)) / 2, top + 208, 0xFF91A4C6);
    }
}
