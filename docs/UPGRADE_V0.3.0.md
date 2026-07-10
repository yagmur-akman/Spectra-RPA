# v0.2.0 → v0.3.0 Güncelleme

1. Yeni ZIP'i mevcut Spectra proje klasörünün üzerine çıkarın.
2. Dosya değişikliklerini onaylayın.
3. Terminalde çalıştırın:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
npm run desktop
```

4. Desktop sol menüden **Recorder** sayfasını açın.
5. Extension klasörünü açıp Chrome'a paketlenmemiş extension olarak yükleyin.

`package-lock.json` public npm registry adreslerini kullanır.
