# Spectra v0.1.0 Komut Referansı

## Makro yapısı

```json
{
  "name": "Makro adı",
  "version": "0.1.0",
  "variables": {},
  "settings": {},
  "commands": []
}
```

## Ortak komut alanları

| Alan | Zorunlu | Açıklama |
|---|---:|---|
| `id` | Evet | Makro içinde benzersiz komut kimliği |
| `command` | Evet | `open`, `click`, `type` veya `wait` |
| `target` | Komuta göre | URL, selector veya locator nesnesi |
| `value` | Komuta göre | Yazılacak metin, bekleme süresi veya wait state |
| `timeout` | Hayır | Komuta özel milisaniye zaman aşımı |
| `retry` | Hayır | İlk denemeden sonra yapılacak tekrar sayısı |
| `continueOnError` | Hayır | Hata sonrası sonraki komuta geçilmesini sağlar |

## `open`

Bir URL açar ve DOM içeriğinin yüklenmesini bekler.

```json
{
  "id": "open-login",
  "command": "open",
  "target": "https://example.com/login"
}
```

## `click`

Bir elementi bulur ve tıklar.

```json
{
  "id": "click-login",
  "command": "click",
  "target": "css=button[type='submit']",
  "retry": 1
}
```

## `type`

Bir input veya textarea alanının mevcut değerini temizleyip yeni değeri yazar.

```json
{
  "id": "type-email",
  "command": "type",
  "target": "label=E-posta",
  "value": "test@example.com"
}
```

## `wait`

### Süre bekleme

`value` milisaniye cinsindedir.

```json
{
  "id": "wait-one-second",
  "command": "wait",
  "value": "1000"
}
```

### Element bekleme

Desteklenen durumlar: `visible`, `hidden`, `attached`, `detached`.

```json
{
  "id": "wait-success",
  "command": "wait",
  "target": "text=İşlem başarılı",
  "value": "visible"
}
```

## Kısa locator formatları

| Format | Örnek |
|---|---|
| CSS | `css=.save-button` |
| XPath | `xpath=//button[@type='submit']` |
| Metin | `text=Kaydet` |
| Test ID | `testid=save-button` |
| Label | `label=E-posta` |
| Placeholder | `placeholder=Arama yapın` |
| Varsayılan CSS | `.save-button` |

## Locator nesnesi

### Role locator

```json
{
  "strategy": "role",
  "role": "button",
  "name": "Kaydet",
  "exact": true
}
```

### Diğer locator türleri

```json
{
  "strategy": "testId",
  "value": "save-button"
}
```

Desteklenen `strategy` değerleri:

- `css`
- `xpath`
- `text`
- `role`
- `testId`
- `label`
- `placeholder`

## Değişkenler

Makro değişkeni:

```json
{
  "variables": {
    "username": "spectra-user"
  }
}
```

Komutta kullanım:

```json
{
  "id": "type-user",
  "command": "type",
  "target": "css=#username",
  "value": "${username}"
}
```

Ortam değişkeni:

```json
{
  "id": "type-password",
  "command": "type",
  "target": "css=#password",
  "value": "${ENV:SPECTRA_TEST_PASSWORD}"
}
```

Şifre gibi hassas değerlerin doğrudan JSON içine yazılması yerine ortam değişkenleri kullanılmalıdır.
