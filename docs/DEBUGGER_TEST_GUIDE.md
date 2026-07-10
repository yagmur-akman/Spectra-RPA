# Spectra v0.6.0 Debugger Test Rehberi

## Kurulum

```powershell
npm install
npm run typecheck
npm test
npm run desktop
```

Beklenen sonuç: `pass 18`, `fail 0`.

## Pause / Resume

Makroyu çalıştırın, **Duraklat** butonuna basın. Aktif komut tamamlandıktan sonra sonraki komutta durmalıdır. **Devam** ile sürdürün.

## Step

`Başlangıçta duraklat` seçeneğini açın. **Adım** her basışta yalnızca bir komut çalıştırmalıdır.

## Breakpoint

Komut tablosunun BP sütunundan kırmızı nokta ekleyin. Komut çalışmadan önce Debugger durmalıdır.

## Seçilenden başlat

Bir komut satırını seçip **Seçilenden başlat** butonuna basın. Önceki komutlar raporda `skipped` görünmelidir.

## Hata kararları

Hatalı locator içeren bir makroda:

- Yeniden dene: aynı komutu tekrar çalıştırır.
- Devam et: hatayı rapora yazar ve sonraki komuta geçer.
- Durdur: çalışmayı sonlandırır.

## Screenshot Timeline

Çalışırken **Görüntü** butonuna basın. Dosya `artifacts/screenshots` altında ve Timeline'da görünmelidir.

## Run History

Son çalıştırmalar durum, süre, hata ve screenshot sayısıyla listelenir. Kayda tıklamak JSON raporunu açar.
