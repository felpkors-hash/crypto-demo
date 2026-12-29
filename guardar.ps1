param([Parameter(Mandatory)][string]$Mensaje)

function Revisar($paso) {
    if ($LASTEXITCODE -ne 0) {
        Write-Host "FALLO en: $paso. Detenido." -ForegroundColor Red
        exit 1
    }
}

npm test;      Revisar "tests"
npm run build; Revisar "build"
npm run lint;  Revisar "lint"
node scripts/verificar-simbolos.mjs; Revisar "verificación de símbolos"

git add .;     Revisar "git add"
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) {
    git commit -m $Mensaje; Revisar "commit"
}
git push;      Revisar "push"

Write-Host "LISTO: todo revisado y subido a GitHub" -ForegroundColor Green
