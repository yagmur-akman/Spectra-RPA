# Spectra v0.1.1 - npm Registry Düzeltmesi

Önceki paketin `package-lock.json` dosyasında geliştirme ortamına özel bir npm registry adresi kalmıştı. Bu sürüm public npm registry kullanır.

## Temiz kurulum (PowerShell)

```powershell
npm config set registry https://registry.npmjs.org/
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm cache verify
npm install
npm run typecheck
npm test
npm run demo
```

`npm install` hâlâ eski bir adrese erişmeye çalışırsa:

```powershell
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm install --registry=https://registry.npmjs.org/
```
