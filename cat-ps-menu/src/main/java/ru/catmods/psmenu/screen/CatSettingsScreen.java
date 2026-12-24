package ru.catmods.psmenu.screen;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.option.ControlsOptionsScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.text.Text;

public final class CatSettingsScreen extends CatMenuScreen {
    public CatSettingsScreen(Screen parent) {
        super(parent, "SETTINGS", "Настройки Minecraft", "SETTINGS");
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
                "ВСЕ НАСТРОЙКИ", "Видео, звук, язык, интерфейс и другое", "⚙", 0xFF7587A7,
                () -> client.setScreen(new OptionsScreen(this, client.options)));

        addMenuCard(startX + cardWidth + gap, y, cardWidth, cardHeight,
                "УПРАВЛЕНИЕ", "Клавиши и назначение кнопок", "⌨", 0xFF397DE0,
                () -> client.setScreen(new ControlsOptionsScreen(this, client.options)));
    }

    @Override
    protected void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        String note = "Изменения применяются к обычным настройкам Minecraft и сохраняются игрой.";
        context.drawTextWithShadow(textRenderer, Text.literal(note),
                (width - textRenderer.getWidth(note)) / 2, height - 82, 0xFF91A4C6);
    }
}
