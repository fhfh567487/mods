package ru.catmods.psmenu.screen;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class CatHomeScreen extends Screen {
    private static final int WHITE = 0xFFF4F7FF;
    private static final int MUTED = 0xFF9BAAC8;
    private static final int PANEL = 0xB814203B;
    private static final int BLUE = 0xFF4A8DFF;
    private long openedAt;

    public CatHomeScreen() {
        super(Text.literal("CAT Play"));
    }

    @Override
    protected void init() {
        openedAt = System.currentTimeMillis();
        int gap = 14;
        int tileWidth = Math.min(196, Math.max(130, (width - 100 - gap * 3) / 4));
        int total = tileWidth * 4 + gap * 3;
        int startX = (width - total) / 2;
        int tileY = Math.max(142, height / 2 - 82);
        int tileHeight = Math.min(174, Math.max(128, height / 3));

        addDrawableChild(tile("МИРЫ", "Одиночная игра", startX, tileY, tileWidth, tileHeight,
                0xFF254D86, button -> MinecraftClient.getInstance().setScreen(new SelectWorldScreen(this))));
        addDrawableChild(tile("СЕТЬ", "Играть с друзьями", startX + tileWidth + gap, tileY, tileWidth, tileHeight,
                0xFF245F75, button -> MinecraftClient.getInstance().setScreen(new MultiplayerScreen(this))));
        addDrawableChild(tile("ПРОФИЛЬ", "Текущий игрок", startX + (tileWidth + gap) * 2, tileY, tileWidth, tileHeight,
                0xFF493D79, button -> MinecraftClient.getInstance().setScreen(new CatProfilesScreen(this))));
        addDrawableChild(tile("НАСТРОЙКИ", "Параметры игры", startX + (tileWidth + gap) * 3, tileY, tileWidth, tileHeight,
                0xFF46536D, button -> MinecraftClient.getInstance().setScreen(
                        new OptionsScreen(this, MinecraftClient.getInstance().options))));

        int bottomWidth = Math.min(260, width - 48);
        addDrawableChild(ButtonWidget.builder(Text.literal("ВЫЙТИ ИЗ ИГРЫ"),
                button -> MinecraftClient.getInstance().scheduleStop())
                .dimensions((width - bottomWidth) / 2, height - 58, bottomWidth, 28).build());
    }

    private ButtonWidget tile(String title, String subtitle, int x, int y, int w, int h,
                              int color, ButtonWidget.PressAction action) {
        return ButtonWidget.builder(Text.literal(title + "\n" + subtitle), action)
                .dimensions(x, y, w, h).build();
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        long elapsed = System.currentTimeMillis() - openedAt;
        double drift = Math.sin(elapsed / 2400.0) * 18.0;
        context.fill(0, 0, width, height, 0xFF070C18);
        context.fill(0, 0, width, height / 2, 0xFF111D38);
        context.fill((int) (width * 0.48 + drift) - 260, -80,
                (int) (width * 0.48 + drift) + 360, height + 80, 0x182B75D8);
        context.fill(0, 0, width, 86, 0xAA080F20);
        context.fill(0, height - 86, width, height, 0x99080F20);

        context.drawTextWithShadow(textRenderer, Text.literal("CAT"),  thirty(), 25, WHITE);
        context.drawTextWithShadow(textRenderer, Text.literal("PLAY  /  MINECRAFT EDITION"), 32, 45, MUTED);

        String player = MinecraftClient.getInstance().getSession().getUsername();
        String account = "●  " + player;
        context.drawTextWithShadow(textRenderer, Text.literal(account),
                width - textRenderer.getWidth(account) - 32, 34, 0xFFE5EDFF);

        String eyebrow = "ТВОЁ ИГРОВОЕ ПРОСТРАНСТВО";
        context.drawTextWithShadow(textRenderer, Text.literal(eyebrow),
                (width - textRenderer.getWidth(eyebrow)) / 2, 103, BLUE);
        String headline = "ВО ЧТО ИГРАЕМ?";
        context.drawTextWithShadow(textRenderer, Text.literal(headline),
                (width - textRenderer.getWidth(headline)) / 2, 121, WHITE);

        int gap = 14;
        int tileWidth = Math.min(196, Math.max(130, (width - 100 - gap * 3) / 4));
        int total = tileWidth * 4 + gap * 3;
        int startX = (width - total) / 2;
        int tileY = Math.max(142, height / 2 - 82);
        int tileHeight = Math.min(174, Math.max(128, height / 3));
        int[] colors = {0xFF254D86, 0xFF245F75, 0xFF493D79, 0xFF46536D};
        String[] symbols = {"▦", "⌁", "◉", "⚙"};
        String[] labels = {"МИРЫ", "СЕТЕВАЯ ИГРА", "ПРОФИЛЬ", "НАСТРОЙКИ"};
        for (int i = 0; i < 4; i++) {
            int x = startX + i * (tileWidth + gap);
            context.fill(x, tileY, x + tileWidth, tileY + tileHeight, 0xAA101A30);
            context.fill(x, tileY, x + tileWidth, tileY + 5, colors[i]);
            context.fill(x + 14, tileY + 18, x + tileWidth - 14, tileY + 19, 0x557F9CCB);
            context.drawTextWithShadow(textRenderer, Text.literal(symbols[i]),
                    x + 20, tileY + 39, 0xFFEAF2FF);
            context.drawTextWithShadow(textRenderer, Text.literal(labels[i]),
                    x + 20, tileY + tileHeight - 48, WHITE);
        }

        String hint = "ВЫБЕРИ РАЗДЕЛ  •  НАВЕДИ КУРСОР И НАЖМИ";
        context.drawTextWithShadow(textRenderer, Text.literal(hint),
                (width - textRenderer.getWidth(hint)) / 2, tileY + tileHeight + 20, MUTED);
        context.drawTextWithShadow(textRenderer, Text.literal("CAT PS MENU"),
                28, height - 28, MUTED);
        context.drawTextWithShadow(textRenderer, Text.literal("JAVA EDITION  •  FABRIC"),
                width - textRenderer.getWidth("JAVA EDITION  •  FABRIC") - 28, height - 28, MUTED);

        super.render(context, mouseX, mouseY, delta);
    }

    private int thirty() {
        return 32;
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return false;
    }
}
