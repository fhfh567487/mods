package ru.catmods.psmenu.screen;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.world.CreateWorldScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.text.Text;

public final class CatSingleplayerScreen extends CatMenuScreen {
    public CatSingleplayerScreen(Screen parent) {
        super(parent, "GAME LIBRARY", "Одиночная игра — создай новый мир или продолжи существующий", "SINGLEPLAYER");
    }

    @Override
    protected void init() {
        super.init();

        int cardWidth = Math.min(310, Math.max(210, (width - 88) / 2));
        int cardHeight = 170;
        int gap = 18;
        int total = cardWidth * 2 + gap;
        int startX = (width - total) / 2;
        int y = Math.max(174, height / 2 - 78);

        addMenuCard(startX, y, cardWidth, cardHeight,
                "СОЗДАТЬ МИР", "Новый мир Minecraft", "＋", 0xFF3D9D91,
                () -> CreateWorldScreen.show(client, () -> client.setScreen(this)));

        addMenuCard(startX + cardWidth + gap, y, cardWidth, cardHeight,
                "МОИ МИРЫ", "Открыть сохранённые миры", "▦", 0xFF397DE0,
                () -> client.setScreen(new SelectWorldScreen(this)));
    }

    @Override
    protected void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        String note = "Все сохранения остаются в стандартной папке Minecraft — мод не переносит и не удаляет миры.";
        context.drawTextWithShadow(textRenderer, Text.literal(note),
                (width - textRenderer.getWidth(note)) / 2, height - 82, 0xFF91A4C6);
    }
}
