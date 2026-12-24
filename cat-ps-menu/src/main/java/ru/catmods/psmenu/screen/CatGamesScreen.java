package ru.catmods.psmenu.screen;

import it.unimi.dsi.fastutil.booleans.BooleanConsumer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.multiplayer.AddServerScreen;
import net.minecraft.client.gui.screen.multiplayer.ConnectScreen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.network.ServerAddress;
import net.minecraft.client.network.ServerInfo;
import net.minecraft.client.option.ServerList;
import net.minecraft.text.Text;

public final class CatGamesScreen extends CatMenuScreen {
    private ServerList serverList;

    public CatGamesScreen(net.minecraft.client.gui.screen.Screen parent) {
        super(parent, "GAMES", "Твои серверы Minecraft — выбери плитку, чтобы подключиться", "GAMES");
    }

    @Override
    protected void init() {
        super.init();

        serverList = new ServerList(client);
        serverList.loadFile();

        addDrawableChild(new CatMenuButton(
                textRenderer, width - 216, 126, 190, 32,
                "ДОБАВИТЬ СЕРВЕР", "", "+", 0xFF4A8DFF,
                true, false, this::openAddServer
        ));

        addDrawableChild(new CatMenuButton(
                textRenderer, width - 410, 126, 180, 32,
                "УПРАВЛЕНИЕ", "", "≡", 0xFF7E91B5,
                true, false, () -> client.setScreen(new MultiplayerScreen(this))
        ));

        int count = serverList.size();
        int visibleCount = Math.min(count, 8);
        int gap = 14;
        int columns = Math.max(1, Math.min(3, (width - 64) / 245));
        int cardWidth = Math.min(280, (width - 64 - gap * (columns - 1)) / columns);
        int cardHeight = Math.min(132, Math.max(108, (height - 255) / 2));
        int startX = Math.max(24, (width - (cardWidth * columns + gap * (columns - 1))) / 2);
        int startY = 174;

        for (int i = 0; i < visibleCount; i++) {
            ServerInfo server = serverList.get(i);
            if (server == null) {
                continue;
            }

            final ServerInfo selectedServer = server;
            String name = selectedServer.name == null || selectedServer.name.isBlank()
                    ? "СЕРВЕР " + (i + 1)
                    : selectedServer.name;
            String address = selectedServer.address == null ? "" : selectedServer.address;
            String icon = name.substring(0, 1).toUpperCase();

            int column = i % columns;
            int row = i / columns;
            int x = startX + column * (cardWidth + gap);
            int y = startY + row * (cardHeight + gap);

            addMenuCard(x, y, cardWidth, cardHeight, name, address, icon, 0xFF397DE0,
                    () -> ConnectScreen.connect(
                            this,
                            client,
                            ServerAddress.parse(selectedServer.address),
                            selectedServer,
                            false,
                            null
                    ));
        }

        if (count < 8) {
            int i = count;
            int column = i % columns;
            int row = i / columns;
            int x = startX + column * (cardWidth + gap);
            int y = startY + row * (cardHeight + gap);
            addMenuCard(x, y, cardWidth, cardHeight,
                    "ДОБАВИТЬ СЕРВЕР", "Сохрани адрес и подключайся", "+", 0xFF4A8DFF,
                    this::openAddServer);
        }
    }

    private void openAddServer() {
        ServerInfo server = new ServerInfo("", "", ServerInfo.ServerType.OTHER);
        BooleanConsumer callback = added -> {
            if (added) {
                serverList.add(server, false);
                serverList.saveFile();
            }
        };
        client.setScreen(new AddServerScreen(this, Text.literal("Добавить сервер"), callback, server));
    }

    @Override
    protected void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        int count = serverList == null ? 0 : serverList.size();
        String summary = count == 0
                ? "Список пока пустой. Добавь свой первый сервер."
                : "СОХРАНЕНО СЕРВЕРОВ: " + count;
        context.drawTextWithShadow(textRenderer, Text.literal(summary), 30, 145, 0xFFB5C5E0);

        if (count == 0) {
            String empty = "ТВОЙ ПЕРВЫЙ СЕРВЕР ЖДЁТ ТЕБЯ";
            context.drawTextWithShadow(textRenderer, Text.literal(empty),
                    (width - textRenderer.getWidth(empty)) / 2, height / 2 + 38, 0xFF91A4C6);
        } else if (count > 8) {
            context.drawTextWithShadow(textRenderer,
                    Text.literal("Показаны первые 8 серверов. Остальные доступны в «Управление»."),
                    30, height - 76, 0xFF91A4C6);
        }
    }
}
