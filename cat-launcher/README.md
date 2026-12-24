# CAT Launcher

Windows launcher prototype built with Electron, React, TypeScript and Vite.

## Build Windows installer

1. Install Node.js LTS (20 or 22 recommended) and ensure it is available in PATH.
2. Extract this folder to a writable location.
3. Double-click `СОБРАТЬ-УСТАНОВЩИК.bat`.
4. When it finishes, the installer will be in `release/CAT-Launcher-Setup-0.1.0.exe`.

The first build needs internet access so npm can download dependencies and Electron's Windows runtime.

Manual commands in PowerShell:

```powershell
npm.cmd install
npm.cmd run dist
```

## Development

```powershell
npm.cmd install
npm.cmd run dev
```

This is an early prototype. Microsoft sign-in, complete loader installation and full CurseForge integration are not yet implemented.


## Новые возможности каталога и запуска

- На главной странице в списке выбора можно выбрать обычную версию Minecraft или одну из сохранённых сборок.
- В разделах «Моды» и «Ресурспаки» есть отдельный выбор сборки. Установка выполняется в папку выбранной сборки.
- Каталог Modrinth загружает популярные проекты, умеет искать по названию и фильтрует по версии Minecraft.
- Моды устанавливаются в `mods`, ресурс-паки — в `resourcepacks`. Перед сохранением проверяется размер и SHA-1 файла, если хеш предоставлен Modrinth.
- Для модов сборка должна использовать загрузчик. Профили Fabric и Quilt подготавливаются при первом запуске сборки. Forge и NeoForge пока требуют отдельного установщика.
- CurseForge пока отображается как источник, но для полноценного каталога требуется API-интеграция и ключ.
