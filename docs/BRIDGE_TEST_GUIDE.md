# Desktop/Extension Bridge Test Rehberi

## Test A — Bridge durumu

1. `npm run desktop` komutunu çalıştırın.
2. **Macro Library** sayfasını açın.
3. `Extension bağlantısı hazır` mesajını doğrulayın.
4. Recorder popup'ını açın.
5. `Spectra Desktop bağlı` ve aynı port numarasını doğrulayın.

## Test B — Tek tık aktarım

1. `npm run recorder:demo` çalıştırın.
2. `http://127.0.0.1:4173` sayfasını açın.
3. Kaydı başlatın.
4. Ad alanını doldurun, şehir seçin ve butona basın.
5. Kaydı durdurun.
6. **Desktop'a gönder** butonuna basın.
7. Desktop'ta aktarım bildirimi görünmelidir.
8. Macro Library içinde yeni kart görünmelidir.
9. `macros/library` altında yeni JSON dosyası oluşmalıdır.

## Test C — Kütüphane otomatik yenileme

1. Desktop açıkken `macros` klasörüne geçerli bir Spectra JSON dosyası kopyalayın.
2. Macro Library listesi birkaç saniye içinde otomatik güncellenmelidir.
3. Dosyayı silin; kart listeden kalkmalıdır.

## Test D — Son oturumlar

1. Recorder'dan iki farklı makro aktarın.
2. Sağdaki **Recorder oturumları** listesinde her iki aktarım görünmelidir.
3. Oturuma tıklayın; makro Automation Console'da açılmalıdır.

## Test E — Desktop kapalı davranışı

1. Spectra Desktop'ı kapatın.
2. Recorder popup'ını açın.
3. `Desktop çevrimdışı` görünmelidir.
4. **Desktop'a gönder** butonu pasif olmalıdır.
