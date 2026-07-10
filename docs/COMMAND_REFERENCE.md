# Spectra Command Reference — v0.4.0

## Değişken kullanımı

Makronun kökünde başlangıç değişkenleri tanımlanır:

```json
{
  "variables": {
    "username": "Yağmur",
    "retryCount": 3,
    "enabled": true
  }
}
```

Komut alanlarında `${username}` biçimiyle kullanılır. Ortam değişkenleri `${ENV:VARIABLE_NAME}` biçiminde okunabilir.

## Tarayıcı komutları

### `open`

```json
{ "id": "open", "command": "open", "target": "https://example.com" }
```

### `click`

```json
{
  "id": "save",
  "command": "click",
  "target": {
    "strategy": "role",
    "role": "button",
    "name": "Kaydet",
    "fallbacks": [{ "strategy": "css", "value": "button.save" }]
  }
}
```

### `type`

```json
{ "id": "email", "command": "type", "target": "css=#email", "value": "${email}" }
```

### `select`

```json
{ "id": "city", "command": "select", "target": "label=Şehir", "value": "podgorica" }
```

### `wait`

```json
{ "id": "pause", "command": "wait", "value": "1000" }
```

```json
{ "id": "wait-success", "command": "wait", "target": "text=Başarılı", "value": "visible" }
```

Element durumları: `attached`, `detached`, `visible`, `hidden`.

## Değişken komutları

### `store`

Sabit veya interpolate edilmiş değeri değişkene kaydeder. `target` değişken adıdır.

```json
{ "id": "set-status", "command": "store", "target": "status", "value": "ready-${INDEX}" }
```

### `storeText`

Elementin görünen metnini değişkene kaydeder.

```json
{
  "id": "read-total",
  "command": "storeText",
  "target": "css=.total",
  "variable": "total"
}
```

Geriye uyumluluk için değişken adı `value` alanında da verilebilir.

### `storeValue`

Input/select/textarea değerini değişkene kaydeder.

```json
{
  "id": "read-email",
  "command": "storeValue",
  "target": "css=#email",
  "variable": "currentEmail"
}
```

## Koşul komutları

### `if / else / endIf`

```json
{
  "id": "eligible",
  "command": "if",
  "condition": {
    "left": "${balance}",
    "operator": "greaterThanOrEqual",
    "right": "100"
  }
},
{ "id": "eligible-status", "command": "store", "target": "status", "value": "eligible" },
{ "id": "eligible-else", "command": "else" },
{ "id": "not-eligible-status", "command": "store", "target": "status", "value": "not-eligible" },
{ "id": "eligible-end", "command": "endIf" }
```

Desteklenen operatörler:

- `equals`, `notEquals`
- `contains`, `notContains`
- `greaterThan`, `greaterThanOrEqual`
- `lessThan`, `lessThanOrEqual`
- `isEmpty`, `isNotEmpty`
- `truthy`, `falsy`
- `matches` — JavaScript düzenli ifadesi

`caseSensitive: true` verilmedikçe metin karşılaştırmaları büyük/küçük harfe duyarsızdır.

## Döngüler

### `while / endWhile`

```json
{
  "id": "wait-counter",
  "command": "while",
  "condition": {
    "left": "${counter}",
    "operator": "lessThan",
    "right": "5"
  },
  "maxIterations": 20
}
```

`maxIterations` varsayılan olarak 1000'dir. Sonsuz döngü güvenlik hatasıyla durdurulur.

### `times / endTimes`

```json
{ "id": "repeat", "command": "times", "value": "3", "variable": "ROW_INDEX" },
{ "id": "write", "command": "type", "target": "css=#row", "value": "Satır ${ROW_INDEX}" },
{ "id": "repeat-end", "command": "endTimes" }
```

`variable` belirtilmezse varsayılan döngü değişkeni `INDEX` olur ve 1'den başlar.

## Alt makro

### `runMacro`

```json
{
  "id": "finalize",
  "command": "runMacro",
  "target": "subflows/finalize.json"
}
```

Göreli yol, çağıran makro dosyasının klasörüne göre çözülür. Alt makro:

- Aynı tarayıcı sekmesini kullanır.
- Aynı değişken havuzunu paylaşır.
- Komut raporlarında `finalize/child-command-id` biçimiyle görünür.
- Döngüsel çağrılara karşı korunur.

## Hata politikası

```json
{
  "id": "optional-banner",
  "command": "click",
  "target": "css=.optional-banner",
  "onError": "continue"
}
```

- `onError: "stop"` — varsayılan davranış, makroyu durdurur.
- `onError: "continue"` — hatayı rapora yazar ve sonraki komuta geçer. Makro sonucu yine `failed` olur.
- Eski `continueOnError: true` alanı desteklenmeye devam eder.

## Ortak alanlar

- `id`: benzersiz komut kimliği
- `command`: komut adı
- `target`: URL, dosya yolu, değişken adı veya locator
- `value`: komut değeri
- `variable`: çıktı/döngü değişkeni
- `condition`: koşul nesnesi
- `maxIterations`: while güvenlik sınırı
- `timeout`: komuta özel zaman aşımı
- `retry`: yeniden deneme sayısı
- `onError`: `stop` veya `continue`
- `description`: kullanıcı dostu açıklama

## Locator Intelligence — v1.0.0

### `confidence`

Recorder tarafından locator kalitesi için 0–100 arasında üretilir. Runner çalışma kararını yalnızca bu değere bağlamaz; ana locator ve fallback sırası JSON içindeki sıraya göre denenir.

### `fingerprint`

Ana locator ve fallback'ler çalışmazsa Runner elementi şu özelliklerin benzerliğiyle arar:

- tag
- role
- görünen/erişilebilir metin
- label
- placeholder
- stabil attribute değerleri
- stabil class tokenları

```json
{
  "strategy": "css",
  "value": "#old-id",
  "confidence": 40,
  "fingerprint": {
    "tag": "button",
    "role": "button",
    "text": "Kaydet",
    "attributes": { "name": "saveAction" }
  }
}
```

### `frame`

Element komutunu belirli iframe içinde çalıştırır:

```json
{
  "id": "pay",
  "command": "click",
  "frame": { "urlIncludes": "payment-provider" },
  "target": { "strategy": "css", "value": "button.confirm" }
}
```

`name` veya `urlIncludes` kullanılabilir.

### `switchPage`

Yeni sekme veya popup'ı aktif Runner sayfası yapar.

```json
{ "id": "popup", "command": "switchPage", "target": "last", "value": "auto" }
```

Modlar:

- `auto`: URL ve başlık eşleştirmesi; `last`/`first` özel hedeflerini destekler.
- `url`: URL içinde target metnini arar.
- `title`: sayfa başlığında target metnini arar.
