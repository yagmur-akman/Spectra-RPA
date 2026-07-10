# Spectra v1.0.0 Recorder & Locator Intelligence Test Rehberi

## 1. Otomatik test

```powershell
npm install
npm run typecheck
npm test
```

Beklenen sonuç:

```text
pass 23
fail 0
```

## 2. Self-healing testi

```powershell
npm run intelligence:demo
```

Runner logunda aşağıdakine benzer bir satır görünmelidir:

```text
Elemente tıklandı. Akıllı locator onarımı kullanıldı (%82).
```

## 3. Recorder locator confidence testi

1. `npm run recorder:demo` komutunu çalıştırın.
2. `http://127.0.0.1:4173` adresini Chrome'da açın.
3. Spectra Recorder ile kaydı başlatın.
4. Input, select ve butonlarda işlem yapın.
5. Kaydı durdurup JSON'u kopyalayın.
6. Locator nesnelerinde `confidence`, ana locator'da `fingerprint` alanlarını kontrol edin.

Beklenen sıra genel olarak:

```text
data-testid > stabil id > label > role > name > placeholder > text > css path > xpath
```

## 4. Iframe testi

Iframe içeren bir sayfada kaydı başlatın. Frame içindeki bir butona tıklayın. Oluşan komutta şu alanlardan biri bulunmalıdır:

```json
"frame": { "name": "frameName" }
```

veya:

```json
"frame": { "urlIncludes": "frame-url" }
```

Makroyu Desktop üzerinden çalıştırdığınızda frame komutu başarılı olmalıdır.

## 5. Popup / yeni sekme testi

1. Recorder kaydı açıkken yeni sekme açan bir butona tıklayın.
2. Yeni sekmede bir işlem yapın.
3. Kaydı durdurun.
4. Komutlar arasında `switchPage` bulunduğunu kontrol edin.
5. Makroyu Desktop'ta çalıştırın.

## 6. Extension yenileme

`chrome://extensions` → Spectra Recorder → **Yeniden yükle**.

Popup sürümü:

```text
Recorder v1.0.0
```
