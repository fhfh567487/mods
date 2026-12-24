package ru.catmods.psmenu.screen;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import net.minecraft.util.Util;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

public final class CatMediaScreen extends CatMenuScreen {
    private Path screenshotDirectory;
    private int screenshotCount;
    private List<String> latestScreenshots = List.of();

    public CatMediaScreen(Screen parent) {
        super(parent, "MEDIA", "Медиатека Minecraft", "MEDIA");
    }

    @Override
    protected void init() {
        super.init();

        screenshotDirectory = client.runDirectory.toPath().resolve("screenshots");
        try {
            Files.createDirectories(screenshotDirectory);
            try (Stream<Path> paths = Files.list(screenshotDirectory)) {
                List<Path> screenshots = paths
                        .filter(Files::isRegularFile)
                        .filter(path -> path.getFileName().toString().toLowerCase().endsWith(".png"))
                        .sorted(Comparator.comparing((Path path) -> path.getFileName().toString()).reversed())
                        .toList();
                screenshotCount = screenshots.size();
                latestScreenshots = screenshots.stream()
                        .limit(7)
                        .map(path -> path.getFileName().toString())
                        .toList();
            }
        } catch (IOException exception) {
            screenshotCount = 0;
            latestScreenshots = List.of();
        }

        addMenuCard(32, 174, Math.min(350, width - 64), 150,
                "СКРИНШОТЫ", screenshotCount + " изображений", "▧", 0xFFB05DCE,
                () -> Util.getOperatingSystem().open(screenshotDirectory));
    }

    @Override
    protected void renderContent(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        context.drawTextWithShadow(textRenderer, Text.literal("ПОСЛЕДНИЕ СКРИНШОТЫ"),
                420, 174, 0xFFB5C5E0);

        if (latestScreenshots.isEmpty()) {
            context.drawTextWithShadow(textRenderer,
                    Text.literal("Пока нет скриншотов. Сделай снимок экрана клавишей F2."),
                    420, 198, 0xFF91A4C6);
        } else {
            for (int i = 0; i < latestScreenshots.size(); i++) {
                context.drawTextWithShadow(textRenderer,
                        Text.literal("▧  " + latestScreenshots.get(i)),
                        420, 199 + i * 19, 0xFFE4ECFC);
            }
        }

        context.drawTextWithShadow(textRenderer,
                Text.literal("Папка: " + screenshotDirectory),
                32, 344, 0xFF71829F);
    }
}
