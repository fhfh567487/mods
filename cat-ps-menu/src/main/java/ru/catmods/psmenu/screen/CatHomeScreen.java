package ru.catmods.psmenu.screen;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.options.OptionsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class CatHomeScreen extends Screen {
    private static final int PANEL = 0xD9141E38;
    private static final int MUTED = 0xFF9EADD0;

    public CatHomeScreen() {
        super(Text.literal("CAT Play"));
    }

    @Override
    protected void init() {
        int buttonWidth = Math.min(310, this.width - 48);
        int x = (this.width - buttonWidth) / 2;
        int y = Math.max(150, this.height / 2 - 30);

        addDrawableChild(ButtonWidget.builder(Text.literal("ИГРАТЬ  ·  МИРЫ"), button ->
                MinecraftClient.getInstance().setScreen(new SelectWorldScreen(this)))
            .dimensions(x, y, buttonWidth, 36).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("СЕТЕВАЯ ИГРА"), button ->
                MinecraftClient.getInstance().setScreen(new MultiplayerScreen(this)))
            .dimensions(x, y + 44, buttonWidth, 36).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("ПРОФИЛИ"), button ->
                MinecraftClient.getInstance().setScreen(new CatProfilesScreen(this)))
            .dimensions(x, y + 88, buttonWidth, 36).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("НАСТРОЙКИ"), button ->
                MinecraftClient.getInstance().setScreen(new OptionsScreen(this, MinecraftClient.getInstance().options)))
            .dimensions(x, y + 132, buttonWidth, 36).build());

        addDrawableChild(ButtonWidget.builder(Text.literal("ВЫЙТИ ИЗ ИГРЫ"), button ->
                MinecraftClient.getInstance().scheduleStop())
            .dimensions(x, y + 176, buttonWidth, 30).build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xFF080D1B);
        context.fill(0, 0, width, height / 2, 0xFF101D3A);
        context.fill(0, height / 2, width, height, 0xFF090F20);

        // Soft blue light panels inspired by a console dashboard.
        context.fill(width / 2 - 360, 0, width / 2 + 360, height, 0x101F66D8);
        context.fill(0, height - 76, width, height, 0x66101830);

        context.drawTextWithShadow(textRenderer, Text.literal("CAT  /  PLAY"), 32, 26, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("MINECRAFT"), 34, 52, MUTED);

        int titleY = Math.max(68, height / 2 - 132);
        context.drawTextWithShadow(textRenderer, Text.literal("ВО ЧТО ИГРАЕМ?"),
                width / 2 - textRenderer.getWidth("ВО ЧТО ИГРАЕМ?") / 2, titleY, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("Твои миры. Твои серверы. Твой мир Minecraft."),
                width / 2 - textRenderer.getWidth("Твои миры. Твои серверы. Твой мир Minecraft.") / 2,
                titleY + 22, MUTED);

        String player = MinecraftClient.getInstance().getSession().getUsername();
        String account = "Игрок: " + player;
        context.drawTextWithShadow(textRenderer, Text.literal(account),
                width - textRenderer.getWidth(account) - 32, 30, 0xFFE4ECFF);

        context.drawTextWithShadow(textRenderer, Text.literal("CAT PS MENU  •  РАННЯЯ ВЕРСИЯ"),
                32, height - 28, MUTED);
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }
}
