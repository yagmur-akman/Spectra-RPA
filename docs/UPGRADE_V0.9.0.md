# v0.8.0 → v1.0.0

1. ZIP içeriğini mevcut proje klasörünün üzerine çıkarın.
2. Eski bağımlılıkları silin.
3. Public npm registry üzerinden temiz kurulum yapın.
4. Typecheck ve testleri çalıştırın.
5. Desktop uygulamasını açın.
6. Chrome'da Spectra Recorder extension'ını yeniden yükleyin.

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
npm run desktop
```

Yeni extension sürümü:

```text
Recorder v1.0.0
```

Yeni Desktop bölümü:

```text
Ayarlar & Yedekleme
```
