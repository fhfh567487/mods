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
