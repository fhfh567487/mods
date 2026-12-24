package ru.catmods.psmenu;

import net.fabricmc.api.ClientModInitializer;

public final class CatPsMenuClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        System.out.println("[CAT PS Menu] Client menu module loaded.");
    }
}
