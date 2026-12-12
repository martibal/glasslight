from pathlib import Path
import tempfile,shutil,subprocess,xml.etree.ElementTree as ET,json,hashlib
p=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
 q=Path(tmp);shutil.copy(p/'capacitor.config.json',q);shutil.copy(p/'release.json',q);cfg=json.loads((q/'capacitor.config.json').read_text());cfg['appId']='no.qa.fixture';(q/'capacitor.config.json').write_text(json.dumps(cfg));shutil.copy(p/'THIRD_PARTY_NOTICES.md',q);shutil.copytree(p/'scripts',q/'scripts');shutil.copytree(p/'android-overlay',q/'android-overlay');a=q/'android/app/src/main';assets=a/'assets/public';shutil.copytree(p/'www',assets);(a/'java/no/qa/fixture').mkdir(parents=True);(a/'java/no/qa/fixture/MainActivity.java').write_text('placeholder');(a/'res/values').mkdir(parents=True)
 (a/'AndroidManifest.xml').write_text('<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:allowBackup="true"><activity android:name=".MainActivity"/></application><uses-permission android:name="android.permission.INTERNET"/></manifest>')
 (a/'res/values/styles.xml').write_text('<resources><style name="AppTheme"/><style name="AppTheme.NoActionBar"/><style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen"><item name="android:background">@drawable/splash</item></style></resources>')
 (q/'android/app/build.gradle').write_text('android {\n applicationId "no.qa.fixture"\n versionCode 1\n versionName "1.0"\n}\n')
 before=hashlib.sha256((p/'www/index.html').read_bytes()).hexdigest();subprocess.run(['python3',str(q/'scripts/prepare_android.py')],check=True)
 ns='http://schemas.android.com/apk/res/android';tools='http://schemas.android.com/tools';m=ET.parse(a/'AndroidManifest.xml').getroot();assert m.find('application').get('{'+ns+'}allowBackup')=='true';assert m.find('application/activity').get('{'+ns+'}screenOrientation')=='portrait';perm=next(x for x in m.findall('uses-permission') if x.get('{'+ns+'}name')=='android.permission.INTERNET');assert perm.get('{'+tools+'}node')=='remove'
 app=m.find('application');assert app.get('{'+ns+'}fullBackupContent')=='@xml/glasslight_backup_rules';assert app.get('{'+ns+'}dataExtractionRules')=='@xml/glasslight_data_extraction_rules'
 for f in ['glasslight_backup_rules.xml','glasslight_data_extraction_rules.xml']:assert (a/'res/xml'/f).read_bytes()==(p/'android-overlay'/f).read_bytes()
 html=(assets/'index.html').read_text();assert html.index('native-store.js')<html.index('assets/');assert 'native-runtime.js' in html and 'frame-src \'none\'' in html
 assert (assets/'favicon.ico').read_bytes()==(p/'www/favicon.ico').read_bytes()
 main=next(f.read_text() for f in (assets/'assets').glob('*.js') if 'function export35()' in f.read_text());start=main.index('function export35()');end=main.index('\nfunction settings35()',start);assert "GL34.t('dialogs.exportFailed')" in main[start:end] and "GL34.t('dialogs.exportFailedText')" in main[start:end] and 'document.documentElement.lang' not in main[start:end]
 subprocess.run(['node',str(p/'scripts/test_export_language.cjs'),str(assets)],check=True)
 for f in assets.rglob('*.js'):subprocess.run(['node','--check',str(f)],check=True)
 assert 'versionName "1.0.0-rc3"' in (q/'android/app/build.gradle').read_text();assert 'versionCode '+str(__import__('os').environ.get('GL_VERSION_CODE','4')) in (q/'android/app/build.gradle').read_text()
 assert before==hashlib.sha256((p/'www/index.html').read_bytes()).hexdigest()
 for f in (a/'java/no/qa/fixture').glob('*.java'):assert '__APP_PACKAGE__' not in f.read_text()
 print('PASS synthetic template integration: actual web assets, manifest/style overlay, native scripts, JS syntax; not Android compilation')
