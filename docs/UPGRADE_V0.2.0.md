# v0.1.1 → v0.2.0 Güncelleme

1. ZIP paketini ayrı bir klasöre çıkarın.
2. İçindeki dosyaları mevcut `Spectra-RPA` proje klasörünüzün üzerine kopyalayın.
3. Dosya değiştirme sorulduğunda onaylayın.
4. VS Code terminalini proje kökünde açın.
5. Aşağıdaki komutları çalıştırın:

```powershell
npm install
npm run typecheck
npm test
npm run desktop
```

`npm install`, yeni Electron masaüstü bağımlılığını ekler. Eski CLI Runner dosyaları silinmez.

Chrome bulunamazsa:

```powershell
npm run install:browser
```

Ardından Spectra içinde `Playwright Chromium` kanalını seçin.
