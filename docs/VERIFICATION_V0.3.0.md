# v0.3.0 Verification

## Otomatik kontroller

- TypeScript typecheck: başarılı
- Runner success senaryosu: başarılı
- Runner failure/retry/screenshot senaryosu: başarılı
- Runner stop senaryosu: başarılı
- `select` komutu: başarılı
- Locator fallback zinciri: başarılı
- Manifest V3 dosya referansları: başarılı
- Popup CSP kontrolü: başarılı

Test özeti:

```text
pass 7
fail 0
```

## Arayüz kontrolü

Desktop Recorder sayfası 1380 × 860 görünümde render edilerek taşma, navigasyon ve yerleşim açısından kontrol edildi.

## Kullanıcı ortamında doğrulanacak

- Chrome'a paketlenmemiş extension olarak yükleme
- Gerçek popup kayıt oturumu
- Content script hover göstergesi
- İndirilen JSON'un Windows Chrome üzerinde yeniden oynatılması
