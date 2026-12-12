# Native Android-mal

App-ID: `[DIN APP-ID, f.eks. no.dittfirma.glasslight]`.

Erstatt hele plassholderen i `capacitor.config.json`. Android CLI genererer applicationId og namespace fra den valgte verdien. `scripts/prepare_android.py` kontrollerer ID-en og erstatter `__APP_PACKAGE__` i Java-malene automatisk. Ikke rediger Java-pakker manuelt. Denne mappen er et overlay, ikke en ferdig generert Android-plattform.

Backup: `glasslight_backup_rules.xml` og `glasslight_data_extraction_rules.xml` kopieres til `android/app/src/main/res/xml/`. Manifestet settes til `allowBackup=true` med begge regelreferanser. NativeSlots bruker `filesDir/glasslight-slots-v1`; SlotDirectory flytter gammel private no-backup-katalog før første lesing. Dokumenteksport ligger fortsatt i cache.
