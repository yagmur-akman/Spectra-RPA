# Spectra Recorder v0.3.0 Test Rehberi

## 1. Kod testleri

Proje kökünde:

```powershell
npm install
npm run typecheck
npm test
```

Beklenen:

```text
pass 7
fail 0
```

## 2. Extension kurulumu

1. Chrome'da `chrome://extensions` açın.
2. **Geliştirici modu** seçeneğini açın.
3. **Paketlenmemiş öğe yükle** butonuna basın.
4. `Spectra-RPA/apps/recorder-extension` klasörünü seçin.
5. Extension kartında hata olmadığını kontrol edin.
6. Spectra Recorder'ı araç çubuğuna sabitleyin.

Dosyalarda değişiklik yaptığınızda extension kartındaki yenile butonuna basmanız gerekir.

## 3. Yerel test sayfasını başlatma

Yeni bir terminalde:

```powershell
npm run recorder:demo
```

Chrome'da `http://127.0.0.1:4173` adresini açın. Test sayfasında şunlar bulunur:

- Metin inputu
- Buton
- Select alanı

## 4. Basit kayıt testi

Adımlar:

1. Popup'ı açın.
2. Makro adı girin.
3. **Kaydı başlat** butonuna basın.
4. Sayfanın sağ üstünde `SPECTRA REC` görünmelidir.
5. Input alanına metin yazın.
6. Select seçimi yapın.
7. Butona tıklayın.
8. Popup'ı açın ve komutların listelendiğini kontrol edin.
9. **Kaydı durdur** seçeneğine basın.
10. **JSON indir** seçeneğine basın.

Beklenen komutlar:

```text
open
type
select
click
```

Input için her harf ayrı komut olmamalıdır. Tek bir `type` komutu içinde son değer yer almalıdır.

## 5. Runner testi

```powershell
npm run desktop
```

1. **Automation Console** sayfasına geçin.
2. **JSON seç** ile indirilen dosyayı açın.
3. Komutların önizlemesini kontrol edin.
4. **Makroyu çalıştır** seçeneğine basın.
5. Aynı işlemlerin Chrome'da tekrarlandığını doğrulayın.

## 6. Locator fallback testi

İndirilen JSON'da bir komutun `target` alanı şu yapıya benzemelidir:

```json
{
  "strategy": "testId",
  "value": "save-button",
  "fallbacks": [
    {
      "strategy": "role",
      "role": "button",
      "name": "Kaydet",
      "exact": true
    },
    {
      "strategy": "css",
      "value": "button.save"
    }
  ]
}
```

Birincil locator artık çalışmasa bile Runner sıradaki fallback locator'ı denemelidir.

## 7. Şifre güvenliği testi

1. Kayıt sırasında password inputuna test değeri yazın.
2. JSON'u indirin.
3. Gerçek şifrenin dosyada bulunmadığını kontrol edin.
4. Değer `${PASSWORD}` olmalıdır.

## Bilinen sınırlar

- Chrome'un kendi `chrome://` sayfaları kaydedilemez.
- Chrome Web Store sayfalarında content script çalıştırılamaz.
- iframe içindeki işlemler bu sürümde kaydedilmez.
- Dosya yükleme inputu henüz desteklenmez.
- Yeni sekmede açılan akışlar otomatik olarak aynı kayıt oturumuna bağlanmaz.
