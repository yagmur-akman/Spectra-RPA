# Spectra Geliştirme Adımları

Bu belge, projenin geliştirme sırasını ve her sürümde teslim edilmesi planlanan özellikleri tanımlar.

---

## Aşama 0 — Proje Planlama ve İskelet

### Amaç

Projenin klasör yapısını, teknoloji seçimlerini, geliştirme kurallarını ve test sürecini belirlemek.

### Teslimatlar

- Proje klasör yapısı
- Geliştirme yol haritası
- Mimari taslak
- ZIP tabanlı sürüm teslim süreci
- Sürüm numaralandırma yapısı

### Test

Bu aşamada çalıştırılabilir uygulama bulunmaz. Dosya ve klasör yapısı kontrol edilir.

### Sürüm

`v0.0.1-planning`

---

## Aşama 1 — JSON Makro Çalıştırıcı ✅ TAMAMLANDI

### Amaç

Elle oluşturulan bir JSON makroyu Playwright ile çalıştırabilen ilk otomasyon motorunu geliştirmek.

### İlk Komutlar

- `open`
- `click`
- `type`
- `wait`
- `select`
- `assertText`
- `screenshot`

### Özellikler

- JSON dosyasını okuma
- Komutları sırayla çalıştırma
- Komut sonucu üretme
- Hata mesajı yazdırma
- Timeout desteği
- Hata anında ekran görüntüsü alma
- Chromium başlatma

### Test Senaryoları

1. Bir web sayfası açılır.
2. Bir input alanına metin yazılır.
3. Bir butona tıklanır.
4. Sayfadaki metin doğrulanır.
5. Başarısız komutta ekran görüntüsü oluşturulur.

### Sürüm

`v0.1.0-runner`

### Tamamlanma Notu

İlk çalışan Runner, yerel demo, otomatik testler, hata ekran görüntüsü ve JSON raporlama ile teslim edildi.

---

## Aşama 2 — Electron Masaüstü Arayüzü

### Amaç

Makroların masaüstü uygulamasından seçilip çalıştırılmasını sağlamak.

### Özellikler

- Electron ana uygulaması
- React tabanlı arayüz
- Makro dosyası seçme
- Çalıştırma butonu
- Durdurma butonu
- Komut listesi
- Canlı log ekranı
- Çalışma durumu göstergesi

### Test Senaryoları

1. Uygulama açılır.
2. JSON makro seçilir.
3. Makro çalıştırılır.
4. Loglar uygulamada görüntülenir.
5. Makro çalışma sırasında durdurulur.

### Sürüm

`v0.2.0-desktop`

---

## Aşama 3 — Makro Editörü

### Amaç

Kullanıcının JSON yazmadan makro oluşturabilmesini ve düzenleyebilmesini sağlamak.

### Özellikler

- Yeni komut ekleme
- Komut silme
- Sürükleyerek sıralama
- Komut türü seçme
- Target ve Value alanları
- Timeout ve retry ayarları
- JSON içe aktarma
- JSON dışa aktarma
- Makro kaydetme

### Test Senaryoları

1. Arayüzden yeni makro oluşturulur.
2. Komutlar eklenir ve sıralanır.
3. Makro kaydedilir.
4. Kaydedilen makro yeniden açılır.
5. Makro başarıyla çalıştırılır.

### Sürüm

`v0.3.0-editor`

---

## Aşama 4 — Tarayıcı Kaydedici Eklentisi

### Amaç

Tarayıcıda yapılan temel işlemleri otomatik olarak makro komutlarına dönüştürmek.

### Kaydedilecek İşlemler

- Sayfa açma
- Link ve buton tıklama
- Input alanına yazma
- Select seçimi
- Checkbox ve radio işlemleri
- Form gönderme
- Sekme değişimi

### Özellikler

- Chrome Manifest V3 eklentisi
- Content script
- Background service worker
- Electron ile eklenti arasında iletişim
- Başlat ve durdur kayıt kontrolleri
- Dayanıklı locator üretimi

### Locator Önceliği

1. `data-testid`
2. ARIA role ve accessible name
3. `id`
4. `name`
5. Benzersiz CSS selector
6. XPath

### Test Senaryoları

1. Kayıt başlatılır.
2. Bir web formu doldurulur.
3. Kayıt durdurulur.
4. Üretilen makro incelenir.
5. Makro tekrar oynatılır.

### Sürüm

`v0.4.0-recorder`

---

## Aşama 5 — Değişken ve Kontrol Akışı Motoru

### Amaç

Makrolara dinamik veri ve programlama mantığı kazandırmak.

### Yeni Komutlar

- `store`
- `storeText`
- `storeAttribute`
- `if`
- `else`
- `endIf`
- `times`
- `while`
- `break`
- `continue`
- `runMacro`

### Özellikler

- `${variable}` formatı
- Ortam değişkenleri
- Global ve makro kapsamı
- Koşul değerlendirme
- Döngü güvenlik limiti
- Alt makro çağırma

### Test Senaryoları

1. Sayfadan metin alınır ve değişkene yazılır.
2. Değişken başka komutta kullanılır.
3. Koşula göre farklı komutlar çalıştırılır.
4. Liste elemanları döngü ile işlenir.
5. Alt makro çağrılır.

### Sürüm

`v0.5.0-flow-engine`

---

## Aşama 6 — Gelişmiş Locator ve Self-Healing

### Amaç

Sayfadaki küçük değişikliklerde makronun hemen bozulmasını önlemek.

### Özellikler

- Bir komut için birden fazla locator
- Locator fallback sırası
- Benzer element puanlama
- Metin, role ve attribute karşılaştırması
- Başarılı fallback locator'ı kaydetme
- Locator test aracı

### Test Senaryoları

1. Bir elementin sınıf adı değiştirilir.
2. Ana locator başarısız olur.
3. Alternatif locator elementi bulur.
4. Kullanıcıya fallback kullanıldığı gösterilir.

### Sürüm

`v0.6.0-self-healing`

---

## Aşama 7 — Veri Kaynakları ve Toplu Çalıştırma

### Amaç

Makroların CSV ve JSON verileriyle çoklu kayıt üzerinde çalışmasını sağlamak.

### Özellikler

- CSV içe aktarma
- JSON veri kaynağı
- Satır bazlı çalıştırma
- Sonuç CSV'si oluşturma
- Başarılı ve başarısız kayıt ayrımı
- Kaldığı yerden devam etme

### Test Senaryoları

1. CSV dosyası yüklenir.
2. Her satır için makro çalışır.
3. Sonuçlar ayrı dosyada saklanır.
4. Hatalı satırdan sonra işlem devam eder.

### Sürüm

`v0.7.0-data-runner`

---

## Aşama 8 — Zamanlama ve Görev Kuyruğu

### Amaç

Makroların belirlenen zamanda veya sırayla otomatik çalıştırılmasını sağlamak.

### Özellikler

- Tek seferlik zamanlama
- Günlük ve haftalık tekrar
- Görev kuyruğu
- Aynı anda çalışma limiti
- Başarısız görev tekrar denemesi
- Çalışma geçmişi

### Sürüm

`v0.8.0-scheduler`

---

## Aşama 9 — Görsel Otomasyon

### Amaç

DOM üzerinden erişilemeyen alanlarda ekran görüntüsü tabanlı otomasyon sağlamak.

### Yeni Komutlar

- `visualClick`
- `visualWait`
- `visualAssert`
- `clickAt`
- `moveTo`

### Özellikler

- OpenCV template matching
- Eşleşme yüzdesi
- Arama bölgesi belirleme
- DPI ve ekran ölçeklendirme desteği
- Birden fazla ekran desteği

### Sürüm

`v0.9.0-visual`

---

## Aşama 10 — OCR ve Masaüstü Otomasyonu

### Amaç

Ekrandaki metni okuyabilmek ve tarayıcı dışındaki Windows uygulamalarını kontrol edebilmek.

### Özellikler

- Tesseract OCR
- Metne göre ekran konumu bulma
- Windows uygulaması açma
- Klavye ve mouse kontrolü
- Pencere bulma ve öne getirme
- Masaüstü ekran görüntüsü alma

### Sürüm

`v1.0.0`

---

## İleri Aşamalar

- Makro mağazası veya şablon sistemi
- Takım içi makro paylaşımı
- Şifreli credential kasası
- Uzaktan çalışan agent sistemi
- API ve webhook tetikleyicileri
- E-posta bildirimleri
- Otomatik güncelleme
- Portable Windows sürümü
- Linux ve macOS desteği
