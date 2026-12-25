!macro customInstall
  ; Remove shortcuts from older CAT Launcher installers.
  Delete "$DESKTOP\CAT Launcher Alpha.lnk"
  Delete "$DESKTOP\CAT Launcher.lnk"
  Delete "$SMPROGRAMS\CAT Launcher Alpha.lnk"
  Delete "$SMPROGRAMS\CAT Launcher\CAT Launcher.lnk"
  Delete "$SMPROGRAMS\CAT Launcher Alpha\CAT Launcher Alpha.lnk"

  ; Create fresh shortcuts using the exact icon copied into resources\cat-launcher.ico.
  CreateDirectory "$SMPROGRAMS\CAT Launcher"
  CreateShortCut "$DESKTOP\CAT Launcher.lnk" "$INSTDIR\CAT Launcher Alpha.exe" "" "$INSTDIR\resources\cat-launcher.ico" 0 SW_SHOWNORMAL "" "CAT Launcher"
  CreateShortCut "$SMPROGRAMS\CAT Launcher\CAT Launcher.lnk" "$INSTDIR\CAT Launcher Alpha.exe" "" "$INSTDIR\resources\cat-launcher.ico" 0 SW_SHOWNORMAL "" "CAT Launcher"
!macroend

!macro customUnInstall
  Delete "$DESKTOP\CAT Launcher.lnk"
  Delete "$SMPROGRAMS\CAT Launcher\CAT Launcher.lnk"
  RMDir "$SMPROGRAMS\CAT Launcher"
!macroend
