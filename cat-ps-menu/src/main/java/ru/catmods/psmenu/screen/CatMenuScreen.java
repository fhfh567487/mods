package ru.catmods.psmenu.screen;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;

/**
 * Shared PS-inspired shell: animated dark background, top navigation,
 * account indicator, page title and a reliable back action.
 */
public abstract class CatMenuScreen extends Screen {
    protected final Screen parent;
    private final String pageTitle;
    private final String pageSubtitle;
    private final String activeTab;

    protected CatMenuScreen(Screen parent, String pageTitle, String pageSubtitle, String activeTab) {
        super(Text.literal(pageTitle));
        this.parent = parent;
        this.pageTitle = pageTitle;
        this.pageSubtitle = pageSubtitle;
        this.activeTab = activeTab;
    }

    @Override
    protected void init() {
        int gap = 7;
        int buttonWidth = Math.min(112, Math.max(76, (width - 190 - gap * 4) / 5));
        int total = buttonWidth * 5 + gap * 4;
        int startX = Math.max(150, (width - total) / 2);
        int y = 22;

        addNavigationButton(startX, y, buttonWidth, "PLAYER", "PLAYER",
                () -> client.setScreen(new CatProfilesScreen(this)));
        addNavigationButton(startX + buttonWidth + gap, y, buttonWidth, "GAMES", "GAMES",
                () -> client.setScreen(new CatGamesScreen(this)));
        addNavigationButton(startX + (buttonWidth + gap) * 2, y, buttonWidth, "MEDIA", "MEDIA",
                () -> client.setScreen(new CatMediaScreen(this)));
        addNavigationButton(startX + (buttonWidth + gap) * 3, y, buttonWidth, "GAME LIBRARY", "SINGLEPLAYER",
                () -> client.setScreen(new CatSingleplayerScreen(this)));
        addNavigationButton(startX + (buttonWidth + gap) * 4, y, buttonWidth, "SETTINGS", "SETTINGS",
                () -> client.setScreen(new CatSettingsScreen(this)));

        String bottomLabel = parent == null ? "ВЫЙТИ ИЗ ИГРЫ" : "НАЗАД";
        Runnable bottomAction = parent == null
                ? () -> MinecraftClient.getInstance().scheduleStop()
                : () -> MinecraftClient.getInstance().setScreen(parent);

        addDrawableChild(new CatMenuButton(
                textRenderer, 24, height - 43, 150, 29,
                bottomLabel, "", "", 0xFF477FE4, true, false, bottomAction
        ));
    }

    private void addNavigationButton(int x, int y, int buttonWidth, String label, String tab, Runnable action) {
        addDrawableChild(new CatMenuButton(
                textRenderer, x, y, buttonWidth, 34,
                label, "", "", 0xFF4A8DFF, true,
                activeTab.equals(tab), action
        ));
    }

    protected final void addMenuCard(
            int x,
            int y,
            int cardWidth,
            int cardHeight,
            String label,
            String subtitle,
            String icon,
            int accent,
            Runnable action
    ) {
        addDrawableChild(new CatMenuButton(
                textRenderer, x, y, cardWidth, cardHeight,
                label, subtitle, icon, accent, false, false, action
        ));
    }

    protected abstract void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks);

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        long time = System.currentTimeMillis();
        int glow = (int) (Math.sin(time / 2600.0) * 16.0);

        context.fill(0, 0, width, height, 0xFF060A14);
        context.fill(0, 0, width, height / 2, 0xFF0D1730);
        context.fill(width / 3 + glow, 80, width + 140 + glow, height, 0x182A5CA8);
        context.fill(-160 - glow, height / 3, width / 2, height + 80, 0x121C4D91);
        context.fill(0, 0, width, 72, 0xD9081020);
        context.fill(0, height - 56, width, height, 0xAA050914);

        context.drawTextWithShadow(textRenderer, Text.literal("CAT"), 25, 27, 0xFFF4F7FF);
        context.drawTextWithShadow(textRenderer, Text.literal("MINECRAFT  /  CONSOLE INTERFACE"),
                25, 45, 0xFF91A4C6);

        String player = MinecraftClient.getInstance().getSession().getUsername();
        String account = "●  " + player;
        context.drawTextWithShadow(
                textRenderer,
                Text.literal(account),
                width - textRenderer.getWidth(account) - 25,
                47,
                0xFFE5EDFF
        );

        context.drawTextWithShadow(textRenderer, Text.literal(pageTitle), 30, 91, 0xFFF4F7FF);
        context.drawTextWithShadow(textRenderer, Text.literal(pageSubtitle), 30, 109, 0xFF9BAAC8);

        renderContent(context, mouseX, mouseY, deltaTicks);

        context.drawTextWithShadow(textRenderer, Text.literal("CAT PS MENU  •  FABRIC 1.21.11"),
                192, height - 25, 0xFF71829F);
        String esc = parent == null ? "НАЖМИ «ВЫЙТИ» ДЛЯ ЗАВЕРШЕНИЯ ИГРЫ" : "ESC  •  НАЗАД";
        context.drawTextWithShadow(textRenderer, Text.literal(esc),
                width - textRenderer.getWidth(esc) - 24, height - 25, 0xFF71829F);

        super.render(context, mouseX, mouseY, deltaTicks);
    }

    @Override
    public boolean shouldCloseOnEsc() {
        return parent != null;
    }

    @Override
    public void close() {
        if (parent != null && client != null) {
            client.setScreen(parent);
        }
    }
}
