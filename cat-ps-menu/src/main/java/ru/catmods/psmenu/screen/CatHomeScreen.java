package ru.catmods.psmenu.screen;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;

public final class CatHomeScreen extends CatMenuScreen {
    public CatHomeScreen() {
        super(null, "ТВОЯ ИГРОВАЯ ПЛАТФОРМА", "Выбери, куда отправиться в Minecraft", "GAMES");
    }

    @Override
    protected void init() {
        super.init();

        int gap = 14;
        int cardWidth = Math.min(260, Math.max(145, (width - 70 - gap * 3) / 4));
        int totalWidth = cardWidth * 4 + gap * 3;
        int startX = (width - totalWidth) / 2;
        int cardY = Math.max(165, height / 2 - 60);
        int cardHeight = Math.min(190, Math.max(132, height / 3));

        addMenuCard(startX, cardY, cardWidth, cardHeight,
                "GAMES", "Серверы Minecraft", "◇", 0xFF397DE0,
                () -> client.setScreen(new CatGamesScreen(this)));
        addMenuCard(startX + cardWidth + gap, cardY, cardWidth, cardHeight,
                "MEDIA", "Скриншоты и медиа", "▧", 0xFFB05DCE,
                () -> client.setScreen(new CatMediaScreen(this)));
        addMenuCard(startX + (cardWidth + gap) * 2, cardY, cardWidth, cardHeight,
                "GAME LIBRARY", "Создать одиночный мир", "▦", 0xFF3D9D91,
                () -> client.setScreen(new CatSingleplayerScreen(this)));
        addMenuCard(startX + (cardWidth + gap) * 3, cardY, cardWidth, cardHeight,
                "SETTINGS", "Полные настройки игры", "⚙", 0xFF7587A7,
                () -> client.setScreen(new CatSettingsScreen(this)));
    }

    @Override
    protected void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        String hint = "PLAYER  •  GAMES  •  MEDIA  •  GAME LIBRARY  •  SETTINGS";
        context.drawTextWithShadow(textRenderer, net.minecraft.text.Text.literal(hint),
                (width - textRenderer.getWidth(hint)) / 2, 137, 0xFF91A4C6);
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }
}
