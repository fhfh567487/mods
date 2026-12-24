package ru.catmods.psmenu.screen;

import net.minecraft.client.font.TextRenderer;
import net.minecraft.client.gui.Click;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.narration.NarrationMessageBuilder;
import net.minecraft.client.gui.widget.ClickableWidget;
import net.minecraft.text.Text;

/**
 * Flat, controller-friendly CAT button. It is rendered as a PS-style tile
 * instead of using Minecraft's default grey button texture.
 */
public final class CatMenuButton extends ClickableWidget {
    private final TextRenderer renderer;
    private final String label;
    private final String subtitle;
    private final String icon;
    private final int accent;
    private final boolean compact;
    private final boolean selected;
    private final Runnable action;

    public CatMenuButton(
            TextRenderer renderer,
            int x,
            int y,
            int width,
            int height,
            String label,
            String subtitle,
            String icon,
            int accent,
            boolean compact,
            boolean selected,
            Runnable action
    ) {
        super(x, y, width, height, Text.literal(label));
        this.renderer = renderer;
        this.label = label;
        this.subtitle = subtitle == null ? "" : subtitle;
        this.icon = icon == null ? "" : icon;
        this.accent = accent;
        this.compact = compact;
        this.selected = selected;
        this.action = action;
    }

    @Override
    protected void renderWidget(DrawContext context, int mouseX, int mouseY, float deltaTicks) {
        int x = getX();
        int y = getY();
        boolean highlighted = isHovered() || isFocused() || selected;

        if (compact) {
            int background = highlighted ? 0xEE243B5C : 0xB8142036;
            context.fill(x, y, x + width, y + height, background);
            context.fill(x, y + height - 3, x + width, y + height,
                    highlighted ? accent : 0x553F5F89);
            int textWidth = renderer.getWidth(label);
            context.drawTextWithShadow(
                    renderer,
                    Text.literal(label),
                    x + (width - textWidth) / 2,
                    y + (height - 8) / 2,
                    highlighted ? 0xFFFFFFFF : 0xFFB8C6DF
            );
            return;
        }

        context.fill(x, y, x + width, y + height,
                highlighted ? 0xEE1D3150 : 0xD4111B30);
        context.fill(x, y, x + 5, y + height, accent);
        context.fill(x + 15, y + 15, x + width - 15, y + 17,
                highlighted ? accent : 0x554F6B96);

        if (!icon.isEmpty()) {
            context.drawTextWithShadow(renderer, Text.literal(icon), x + 20, y + 31, 0xFFF0F5FF);
        }

        context.drawTextWithShadow(
                renderer,
                Text.literal(label),
                x + 18,
                y + height - 43,
                0xFFF4F7FF
        );

        if (!subtitle.isEmpty()) {
            context.drawTextWithShadow(
                    renderer,
                    Text.literal(subtitle),
                    x + 18,
                    y + height - 25,
                    0xFF9BAAC8
            );
        }

        if (highlighted) {
            context.fill(x + 5, y + 4, x + width - 4, y + 6, accent);
            context.fill(x + width - 5, y + 6, x + width - 3, y + height - 6, 0xAAFFFFFF);
        }
    }

    @Override
    public void onClick(Click click, boolean doubled) {
        super.onClick(click, doubled);
        if (active && action != null) {
            action.run();
        }
    }

    @Override
    protected void appendClickableNarrations(NarrationMessageBuilder builder) {
        appendDefaultNarrations(builder);
    }
}
