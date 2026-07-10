# v0.3.0 → v0.4.0 Upgrade

1. ZIP içeriğini proje köküne kopyalayın.
2. Dosya değişikliklerini onaylayın.
3. Bağımlılıkları temiz kurun:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
```

Recorder extension manifest sürümü değiştiği için `chrome://extensions` sayfasında Spectra Recorder kartındaki yenileme ikonuna basın.

Mevcut v0.3.0 makroları değişiklik gerektirmeden çalışır. `continueOnError` desteklenmektedir; yeni makrolarda `onError` alanı önerilir.
