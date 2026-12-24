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


## Интеграции (новая ветка разработки)

### Microsoft account

- В настройках лаунчера укажи Application (client) ID своего приложения Microsoft Entra.
- Приложение должно быть зарегистрировано как public client и поддерживать личные Microsoft accounts; включи public client/device-code flow.
- В разделе «Аккаунты» нажми «Войти через Microsoft», введи показанный код на странице Microsoft и нажми «Проверить вход».
- Токены сохраняются в Windows через Electron safeStorage; пароль Microsoft лаунчер не получает.
- После OAuth проверяются Xbox Live, XSTS, Minecraft profile и entitlement Minecraft.
- Важно: Microsoft может отклонить собственный Client ID на стороне Minecraft Services (например, Invalid app registration). Обычная регистрация Entra сама по себе не гарантирует разрешение доступа к Minecraft Services. Нужен Client ID, которому разрешён этот сценарий; не используй чужие секреты или токены.

### CurseForge

- Создай API key в официальном кабинете CurseForge for Studios и введи его в настройках CAT Launcher.
- Ключ хранится в зашифрованном локальном файле Windows, не в исходниках и не в GitHub.
- Поиск поддерживает Minecraft mods и resource packs, версию игры, загрузчик, популярность/дату и категории.
- CurseForge может ограничивать API-доступ или скачивание отдельных файлов по условиям своего сервиса.

### Зависимости и загрузчики

- При установке проекта Modrinth/CurseForge CAT Launcher пытается установить обязательные зависимости рекурсивно.
- Проверяются имя файла, размер и SHA-1, если источник предоставляет хеш.
- Forge и NeoForge устанавливаются официальными JAR-инсталляторами в папку выбранной сборки; для этого нужна Java.
- Установку и запуск необходимо проверить на каждой конкретной версии Minecraft и загрузчика. Неподдерживаемые комбинации не должны считаться установленными.

Эта ветка является экспериментальной. Перед публикацией релиза обязательны Windows CI, тест входа Microsoft, установка Forge/NeoForge и пробная установка модов с зависимостями.
