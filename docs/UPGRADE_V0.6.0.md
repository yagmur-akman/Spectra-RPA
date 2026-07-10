# v0.5.0 → v0.6.0

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm install
npm run typecheck
npm test
npm run desktop
```

Extension dosyaları değişmediği için Chrome extension reload zorunlu değildir.
