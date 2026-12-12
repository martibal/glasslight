# RC2 – viktig før skybygg

Bruk `version_name = 1.0.0-rc3`, `version_code = 4` (eller høyere enn siste faktiske opplasting), og din permanente `confirm_app_id`. Workflow er uendret og har historiske standardverdier som må overstyres. Førstegangsopplasting med Git kreves fordi største ressurs er ca. 27,7 MB (over 25 MiB). Kjør webverifikasjonen som beskrevet i START_HER.md. Ingen skybygg er startet.

# Bygg Glasslight i GitHub Actions — trinn for trinn

Dette er QA-bygg, ikke automatisk publisering til Google Play. Du trenger ikke Android Studio eller Android SDK på din egen maskin. Førstegangsopplasting krever Git (eller GitHub Desktop) fordi én JavaScript-fil er ca. 31 MB, over GitHubs nettlesergrense på 25 MiB per fil. Nøkkelen opprettes på en enhet du kontrollerer; ikke på en delt nettside eller i en chat. Eksemplene er for Windows PowerShell, med JDK 21 og Git installert. På macOS/Linux kan tilsvarende keytool/git brukes. GitHub Actions bygger på Ubuntu med Node 22, JDK 21 og SDK 36.

## 1. Bekreft Android-identiteten

I `capacitor.config.json` står den obligatoriske plassholderen `[DIN APP-ID, f.eks. no.dittfirma.glasslight]`. **Erstatt hele verdien med din valgte, unike app-ID før første commit/skybygg.** Ikke bruk eksempel-ID-en bokstavelig. Bruk små bokstaver og minst tre punktseparerte ledd. Eksemplet er ikke en reservert eller verifisert ledig ID. Rediger bare `appId` i JSON; det genererte Android-prosjektets applicationId, namespace og Java-pakker avledes av den samme verdien (overlay bruker `__APP_PACKAGE__` som mal). `confirm_app_id` i Actions må være nøyaktig samme ID. Arbeidsflyten avviser uerstattet plassholder, eksempel-ID og ugyldig syntaks før npm/Gradle. Ikke endre ID etter Play-registrering: Android identifiserer appdata, backup og oppgraderinger med appidentitet og signatur. Versjonsnavnet for første QA er `0.1.0-qa`, versionCode `1`; øk versionCode for hver nye Play-opplasting. Velg endelig offentlig versjonsnavn før release.

## 2. Opprett et privat repo

1. Gå til https://github.com/new og velg din konto som eier. Bruk eksempelvis `glasslight-android` som navn, separat fra eksisterende Glasslight-repo. Velg **Private**. Ikke opprett README, .gitignore eller lisens her (prosjektet har disse filene/egne notices). Trykk **Create repository**.
2. Last ned prosjekt-ZIP, pakk ut hele arkivet til en egen mappe. Roten skal inneholde `package.json`, `www`, `scripts`, `android-overlay`, `capacitor.config.json` og `.github/workflows/android.yml`. Skjulte mapper må være med. Ikke legg andre gamle byggepakker eller en signeringsmappe inn i repoet.
3. Åpne PowerShell i den mappen. Kjør (erstatt BRUKERNAVN med GitHub-brukernavnet):

```powershell
git init -b main
git add .
git status
git commit -m "Glasslight P3-8 QA cloud build"
git remote add origin https://github.com/BRUKERNAVN/glasslight-android.git
git push -u origin main
```

Hvis Git ber om navn/e-post, bruk dine normale Git-innstillinger (`git config user.name`, `git config user.email`). Autentiser med Git Credential Manager/GitHub Desktop og GitHub i nettleseren; aldri sett et passord eller token inn i Git-URL. Alternativt: åpne prosjektmappen som lokalt repo i GitHub Desktop, commit, Publish repository og velg privat. Kontroller i GitHub at `www/index.html` og `.github/workflows/android.yml` finnes. Ikke push til det eksisterende spillets main. GitHub Actions skal være aktivert i repoets Settings → Actions → General.

## 3. Lag en upload key (én gang, utenfor Git-repoet)

Installer en betrodd Java 21 JDK hvis `keytool -help` ikke fungerer (f.eks. Eclipse Temurin fra https://adoptium.net/). Kun JDK er nødvendig, ikke Android Studio.

```powershell
$dir = Join-Path $env:USERPROFILE 'Glasslight-signing'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$ks = Join-Path $dir 'glasslight-upload.p12'
keytool -genkeypair -v -keystore $ks -storetype PKCS12 -alias glasslight-upload -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Glasslight Upload, O=Glasslight, C=NO"
```

Keytool ber om et passord. Bruk et langt, unikt passord lagret i passordhåndterer. PKCS12 bruker samme nøkkel- og store-passord; begge GitHub Secrets får derfor samme verdi. Oppbevar original nøkkelfil og passord separat, og lag minst to beskyttede, verifiserte sikkerhetskopier. Ikke generer en ny nøkkel for hver bygging. **Base64 er ikke kryptering**. Ikke send p12, base64 eller passord i chat, Git, e-post eller Actions-artefakter. På en telefon: bruk bare en lokal, betrodd Java/keytool-installasjon dersom tilgjengelig; ellers gjør nøkkelsteget på en betrodd PC. Vi har ikke laget en ekte nøkkel for deg.

Kontroller nøkkelen (fingeravtrykket er offentlig, passordet tastes interaktivt):

```powershell
keytool -list -v -keystore $ks -storetype PKCS12 -alias glasslight-upload
```

Noter SHA256-fingeravtrykket. For Google Play App Signing brukes dette som **upload key**. Google kan signere de distribuerte APK-ene med en annen app signing key. Derfor kan ikke en lokalt signert QA-APK nødvendigvis oppgradere en Play-installert app med samme pakke-ID, og motsatt. Eksporter spillerprofilen før avinstallering; ikke avinstaller en ekte profil uten kontrollert kopi.

## 4. Legg inn fire repository secrets

Åpne repoet i GitHub → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Opprett:

| Name | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 av hele PKCS12-filen, ikke filnavn |
| `ANDROID_KEYSTORE_PASSWORD` | Passordet fra keytool |
| `ANDROID_KEY_ALIAS` | `glasslight-upload` |
| `ANDROID_KEY_PASSWORD` | Samme passord som keystore for PKCS12 |

For base64, kopier direkte til utklippstavlen uten å skrive en ekstra fil:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes($ks)) | Set-Clipboard
```

Lim inn i `ANDROID_KEYSTORE_BASE64`, lagre, tøm utklippstavlen (`Set-Clipboard -Value ' '`). Ikke lim verdien i en terminalkommando eller i README. Passord kopieres fra passordhåndtereren til de øvrige secret-feltene. Se https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets.

Ikke gi andre skrivetilgang til repoet eller kjør signeringsflyten på fremmede kodeendringer. Begrens main og gjennomgå alle workflow-endringer før kjøring. Workflow er manuelt utløst på main, med `contents: read`. Byggejobben får ingen signeringshemmeligheter; bare signeringssteget i en separat job får dem. Signeringsnøkkelen dekodes til en midlertidig fil med restriktive rettigheter, og slettes ved avslutning. Ingen nøkkelmateriale inngår i artifacts. Actions-referanser bruker verifiserte major-versjonsnavn, ikke immutable commit-SHA; før offentlig release bør du låse dem til gjennomgåtte commit-SHA-er.

## 5. Kjør første skybygg (gjerne uten signering)

1. Repo → **Actions** → **Glasslight Android — signed QA build** → **Run workflow**.
2. Branch: `main`; `confirm_app_id`: din faktiske ID (ikke plassholderen), `version_code`: `1`, `version_name`: `0.1.0-qa`. Du kan først fjerne haken ved `sign_release` for å verifisere native kompilering uten nøkkel. Trykk Run workflow.
3. Byggejobben installerer eksakte direkte Capacitor 8.0.0-avhengigheter. Første kjøring løser transitive versjoner og lager `package-lock.json`, deretter `npm ci`. Den installerer Android SDK 36, genererer `android/` med CLI og bruker vårt overlay. Gradle lager usignert APK/AAB og sjekker ID, versionCode, targetSdk 36, Auto Backup-attributter i APK-manifestet og fravær av INTERNET i APK.
4. På vellykket kjøring: åpne run-siden og last ned `glasslight-unsigned-and-build-evidence`. Behold `package-lock.json` i prosjektroten, commit/push denne (fra første Actions-kjøring), så bruker alle senere kjøringer samme transitive npm-lås. Ikke commit de usignerte binærene. Første build har ikke en forhåndsverifisert lockfile fordi npm-registeret var utilgjengelig i dette miljøet.
5. Ved feil: åpne det røde steget, kopier den konkrete feilloggen (aldri secrets) og send den tilbake med commit-ID og run-ID. Kjør ikke `npm audit fix --force` eller bytt versjoner tilfeldig. Feil ved native kompilering eller endelig manifest er en stopp-port.

## 6. Kjør signert QA-bygg

Start samme workflow på `main`, bekreft application ID, versionCode og versionName. Huk av `sign_release`. Når byggejobben lykkes, laster signeringsjobben ned akkurat de usignerte binærene fra denne kjøringen og sjekker SHA-256. AAB signeres med `jarsigner`; APK zipalignes og signeres med `apksigner`. Begge signaturer og sertifikatfingeravtrykk kontrolleres. Hent artefakten **`glasslight-signed-android-1`** på run-siden (tallet følger versionCode). Den inneholder:

- `Glasslight-release.apk` — installerbar QA-app hvis telefonens OS støttes og signaturen er kompatibel med eventuell tidligere installasjon.
- `Glasslight-release.aab` — signert upload-bundle til senere Play Console intern testing; kan ikke installeres direkte på telefon.
- `SHA256SUMS`, sertifikatfingeravtrykk, signaturverifisering, APK permissions, build-info og lockfile.

Sammenlign sertifikatfingeravtrykket mot steg 3 (SHA-256 uten kolon). Artifacts er tilgjengelige for repoets autoriserte brukere og utløper; last ned privat. Ingen automatisk Play-upload er konfigurert.

## 7. Test og videre arbeid

Installer først på en testprofil. Kjør hele `QA.md` og den separate `www`-pakken. Bruk original sikkerhetskopi fra HTML-versjon; nettleserens `content://`-lagring kan ikke leses av en annen Android-app/origin. Import i appen er veien inn. Behold originalkopien. Test bakgrunn, tvangsstopp, gjenoppretting og ny eksport før ekte spillerprofil tas i bruk. Signert build er ikke lik produktgodkjenning. Avvent ekstern QA og P3-8 godkjenning, kontaktadresse, lisensgjennomgang, endelig appikon og Play-oppsett.

## 8. Android Auto Backup (CP03)
Fremdriftsfilene lagres i `filesDir/glasslight-slots-v1`. En eksisterende CP02-katalog i `noBackupFilesDir` flyttes før første native lesing, uten å omskrive slot-innholdet. Ved to eksisterende kataloger vinner en ferdig initialisert ny katalog; uavklarte konflikter låser lagringen i stedet for å overskrive. `allowBackup=true` og de to XML-regelsettene tillater kun hovedkopi, speil, tidligere revisjon, tre eldre migreringsslots, daglig historikk og initialiseringsmarkør. Ingen cache, WebView-data, signeringsnøkler, midlertidig eksport, `.new`, `.reset-stage` eller andre temporære filer inkluderes. Appen får fortsatt ikke INTERNET-tillatelse; Androids systemtjeneste håndterer backup. 

Auto Backup er betinget av brukerens Android-innstillinger, transport/Google-konto, kompatibel appidentitet og signatur, tilgjengelig lagringskvote og systemets tidsplan. Skytjenesten har en grense på 25 MB per app; de inkluderte fremdriftskopiene teller samlet. Det er ikke en garanti for øyeblikkelig gjenoppretting, så behold manuell eksport som reserve. Test både systemets backup/restore og telefonbytte før release. Se https://developer.android.com/identity/data/autobackup.

## Referanser
- https://capacitorjs.com/docs/v8/getting-started/environment-setup
- https://capacitorjs.com/docs/v8/android/setting-target-sdk
- https://developer.android.com/build/building-cmdline
- https://developer.android.com/studio/publish/app-signing
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
