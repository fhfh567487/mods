package ru.catmods.psmenu.screen;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class CatProfilesScreen extends Screen {
    private final Screen parent;

    public CatProfilesScreen(Screen parent) {
        super(Text.literal("Профили CAT"));
        this.parent = parent;
    }

    @Override
    protected void init() {
        int buttonWidth = Math.min(280, width - 48);
        addDrawableChild(ButtonWidget.builder(Text.literal("НАЗАД К ИГРЕ"),
                button -> MinecraftClient.getInstance().setScreen(parent))
                .dimensions((width - buttonWidth) / 2, height - 62, buttonWidth, 32).build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xFF080D1B);
        context.fill(0, 0, width, height / 2, 0xFF111D38);
        context.fill(0, 0, width, 76, 0xAA080F20);
        context.drawTextWithShadow(textRenderer, Text.literal("CAT  /  PLAY"), 30, 28, 0xFFF4F7FF);

        String eyebrow = "УЧЁТНАЯ ЗАПИСЬ";
        context.drawTextWithShadow(textRenderer, Text.literal(eyebrow),
                (width - textRenderer.getWidth(eyebrow)) / 2, 91, 0xFF4A8DFF);
        String title = "ТВОЙ ПРОФИЛЬ";
        context.drawTextWithShadow(textRenderer, Text.literal(title),
                (width - textRenderer.getWidth(title)) / 2, 112, 0xFFF4F7FF);

        int cardWidth = Math.min(430, width - 48);
        int left = (width - cardWidth) / 2;
        int top = 154;
        context.fill(left, top, left + cardWidth, top + 150, 0xCC17243D);
        context.fill(left, top, left + 5, top + 150, 0xFF4A8DFF);

        String name = MinecraftClient.getInstance().getSession().getUsername();
        String initial = name.isEmpty() ? "?" : name.substring(0, 1).toUpperCase();
        context.fill(left + 24, top + 26, left + 88, top + 90, 0xFF315C9A);
        context.drawTextWithShadow(textRenderer, Text.literal(initial),
                left + 47 - textRenderer.getWidth(initial) / 2, top + 48, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal(name), left + 108, top + 34, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("ТЕКУЩИЙ ИГРОК MINECRAFT"),
                left + 108, top + 56, 0xFF9BAAC8);
        context.drawTextWithShadow(textRenderer, Text.literal("Аккаунт активен в этой игровой сессии."),
                left + 24, top + 108, 0xFFD4DDF0);

        String note1 = "Управление Microsoft-аккаунтами остаётся в CAT Launcher.";
        String note2 = "Здесь отображается профиль, с которым запущен Minecraft.";
        context.drawTextWithShadow(textRenderer, Text.literal(note1),
                (width - textRenderer.getWidth(note1)) / 2, top + 176, 0xFF9BAAC8);
        context.drawTextWithShadow(textRenderer, Text.literal(note2),
                (width - textRenderer.getWidth(note2)) / 2, top + 194, 0xFF9BAAC8);
        super.render(context, mouseX, mouseY, delta);
    }
}
