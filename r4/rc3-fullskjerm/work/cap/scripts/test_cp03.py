"""Verify CP03 backup allowlist, local language additions, app identity and actual JVM directory migration."""
from pathlib import Path
import json,re,subprocess,tempfile,xml.etree.ElementTree as ET,sys
from validate_app_id import validate,PLACEHOLDER
p=Path(__file__).resolve().parents[1];o=p/'android-overlay';src=(o/'NativeSlots.java').read_text()
expected={'glasslight.phase13.test.v1','glasslight.phase13.test.v1.mirror','glasslight.phase13.test.v1.previous','glasslight.master.lab115.v1','glasslight.master.lab115.v1.previous','glasslight.experience.v1','glasslight.phase13.test.daily.v1','initialized-v1'}
expected={'glasslight-slots-v1/'+x for x in expected}
def rules(root):
    items=list(root);assert len(items)==len(expected)
    assert all(x.tag=='include' and x.attrib.keys()=={'domain','path'} and x.get('domain')=='file' for x in items)
    assert {x.get('path') for x in items}==expected
old=ET.parse(o/'glasslight_backup_rules.xml').getroot();assert old.tag=='full-backup-content';rules(old)
new=ET.parse(o/'glasslight_data_extraction_rules.xml').getroot();assert new.tag=='data-extraction-rules';assert [x.tag for x in new]==['cloud-backup','device-transfer'];[rules(x) for x in new]
assert 'dir=new File(ctx.getFilesDir(),"glasslight-slots-v1")' in src and 'legacyDir=new File(ctx.getNoBackupFilesDir(),"glasslight-slots-v1")' in src
assert 'SlotDirectory.migrate(legacyDir,dir,"1".equals(markerValue))' in src and 'ready() throws IOException {ensureLayout();' in src
assert 'getCacheDir()' in (o/'GlasslightFiles.java').read_text()
print('PASS 3 explicit allowlists; 8 stable paths each; no staging/cache; migration invoked before readiness')
for bad in [PLACEHOLDER,'no.dittfirma.glasslight','no.Invalid.app','no.app','a.b..c','a.b.0','a.b.c;echo']:
    try:validate(bad)
    except ValueError:pass
    else:raise AssertionError(bad)
assert validate('no.qa.fixture')=='no.qa.fixture'
app=json.loads((p/'capacitor.config.json').read_text())['appId'];assert app==PLACEHOLDER or validate(app)==app
workflow=(p/'.github/workflows/android.yml').read_text();assert 'scripts/validate_app_id.py' in workflow and 'android:allowBackup' in workflow and 'android:dataExtractionRules' in workflow
assert workflow.index('scripts/validate_app_id.py')<workflow.index('npm install --package-lock-only')
print('PASS placeholder and 6 invalid IDs rejected; concrete ID accepted; CI validates before install')
s=(p/'www/index.html').read_text();data=json.loads(re.search(r'<script\b[^>]*id="glP34Resources"[^>]*>(.*?)</script>',s,re.S)[1]);
assert set(data['nb']['dialogs'])==set(data['en']['dialogs'])
assert data['nb']['dialogs']['exportFailed']=='Eksport mislyktes' and data['en']['dialogs']['exportFailed']=='Export failed'
assert all(data[lang]['dialogs']['exportFailedText'] for lang in ['nb','en'])
assert '<link rel="icon" href="favicon.ico" type="image/x-icon">' in s and (p/'www/favicon.ico').is_file()
print('PASS GL34 failure keys for both languages; local ICO link')
with tempfile.TemporaryDirectory() as tmp:
    q=Path(tmp);f=q/'SlotDirectory.java';f.write_text((o/'SlotDirectory.java').read_text().replace('__APP_PACKAGE__','no.qa.fixture'))
    subprocess.run(['javac','-d',str(q),str(f),str(p/'scripts/SlotDirectoryTest.java')],check=True)
    subprocess.run(['java','-cp',str(q),'no.qa.fixture.SlotDirectoryTest'],check=True)
