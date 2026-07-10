# Geliştirme ve Test Akışı

Her geliştirme aşağıdaki yöntemle teslim edilir.

## 1. Sürüm Hazırlama

Her tamamlanan aşama ayrı bir sürüm numarası alır.

Örnekler:

- `spectra-v0.1.0-runner.zip`
- `spectra-v0.2.0-desktop.zip`
- `spectra-v0.4.0-workflow-engine.zip`

## 2. ZIP İçeriği

Her ZIP paketinde aşağıdakiler bulunur:

- Güncel kaynak kod
- `README.md`
- Kurulum adımları
- Test senaryoları
- Bilinen sorunlar
- `CHANGELOG.md`
- Gerekli örnek makrolar

## 3. Kullanıcı Testi

Kullanıcı ZIP dosyasını indirir, klasöre çıkarır ve ilgili sürümün README dosyasındaki adımları uygular.

Her test sonucunda şu bilgiler paylaşılır:

- İşletim sistemi
- Node.js sürümü
- Test edilen adım
- Beklenen sonuç
- Gerçekleşen sonuç
- Hata mesajı
- Varsa ekran görüntüsü

## 4. Düzeltme Sürümleri

Bir geliştirme aşamasında hata bulunursa patch sürümü oluşturulur.

Örnek:

- İlk teslim: `v0.2.0`
- İlk hata düzeltmesi: `v0.2.1`
- İkinci hata düzeltmesi: `v0.2.2`

Yeni özellik eklenirse minor sürüm artırılır.

## 5. Kabul Kriteri

Bir aşama, tanımlanan testlerin tamamı başarıyla geçince tamamlanmış kabul edilir.

Bir sonraki aşamaya geçmeden önce kritik hatalar giderilir.
