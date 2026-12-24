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
        int w = Math.min(300, width - 40);
        int x = (width - w) / 2;
        addDrawableChild(ButtonWidget.builder(Text.literal("НАЗАД"), button ->
                MinecraftClient.getInstance().setScreen(parent))
            .dimensions(x, height - 58, w, 32).build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xFF080D1B);
        context.fill(0, 0, width, height / 2, 0xFF101D3A);
        String heading = "ПРОФИЛЬ ИГРОКА";
        context.drawTextWithShadow(textRenderer, Text.literal(heading),
                width / 2 - textRenderer.getWidth(heading) / 2, 54, 0xFFFFFFFF);

        String name = MinecraftClient.getInstance().getSession().getUsername();
        String current = "Сейчас в игре: " + name;
        context.drawTextWithShadow(textRenderer, Text.literal(current),
                width / 2 - textRenderer.getWidth(current) / 2, 104, 0xFFE4ECFF);

        String note = "Учётная запись Minecraft управляется лаунчером.";
        context.drawTextWithShadow(textRenderer, Text.literal(note),
                width / 2 - textRenderer.getWidth(note) / 2, 132, 0xFF9EADD0);

        String note2 = "Добавление и переключение Microsoft-аккаунтов";
        String note3 = "будет доступно через CAT Launcher.";
        context.drawTextWithShadow(textRenderer, Text.literal(note2),
                width / 2 - textRenderer.getWidth(note2) / 2, 164, 0xFF9EADD0);
        context.drawTextWithShadow(textRenderer, Text.literal(note3),
                width / 2 - textRenderer.getWidth(note3) / 2, 182, 0xFF9EADD0);
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return true;
    }
}
