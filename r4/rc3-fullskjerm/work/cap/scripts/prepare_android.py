#!/usr/bin/env python3
"""Apply reviewed overlays to a fresh Capacitor 8 platform, after cap sync android."""
from pathlib import Path
import json,re,os,xml.etree.ElementTree as ET,shutil,hashlib
from validate_app_id import validate
p=Path(__file__).resolve().parents[1];cfg=json.loads((p/'capacitor.config.json').read_text());app=validate(cfg['appId'])
release=json.loads((p/'release.json').read_text());version=os.environ.get('GL_VERSION_CODE',str(release['versionCode']));assert re.fullmatch(r'[1-9][0-9]{0,8}',version) and int(version)>=release['versionCode'], 'versionCode must be at least 4 (and exceed any previously uploaded code)'
name=os.environ.get('GL_VERSION_NAME',release['versionName']);assert name==release['versionName'], 'Use version_name 1.0.0-rc3 in the unchanged workflow'
android=p/'android';a=android/'app/src/main';assets=a/'assets/public';overlay=p/'android-overlay';assert (assets/'index.html').is_file(), 'Run cap add android and cap sync android first'
# No remote URL, only packaged local origin. Remove network permission even if a library declares it.
ns='http://schemas.android.com/apk/res/android';tools='http://schemas.android.com/tools';ET.register_namespace('android',ns);ET.register_namespace('tools',tools);A=lambda k:'{'+ns+'}'+k;T=lambda k:'{'+tools+'}'+k
m=a/'AndroidManifest.xml';tree=ET.parse(m);root=tree.getroot();application=root.find('application');assert application is not None;activity=next(x for x in application.findall('activity') if x.get(A('name'),'').endswith('MainActivity'))
for n in list(root.findall('uses-permission')):
 if n.get(A('name')) in ('android.permission.INTERNET','android.permission.VIBRATE'):root.remove(n)
ET.SubElement(root,'uses-permission',{A('name'):'android.permission.INTERNET',T('node'):'remove'});ET.SubElement(root,'uses-permission',{A('name'):'android.permission.VIBRATE'})
application.set(A('allowBackup'),'true');application.set(A('fullBackupContent'),'@xml/glasslight_backup_rules');application.set(A('dataExtractionRules'),'@xml/glasslight_data_extraction_rules');application.set(A('usesCleartextTraffic'),'false');application.set(A('icon'),'@drawable/glasslight_icon');application.set(A('roundIcon'),'@drawable/glasslight_icon');activity.set(A('screenOrientation'),'portrait')
# Android 16 large screens may ignore orientation unless this opt-out is set (target API 36).
prop='android.window.PROPERTY_COMPAT_ALLOW_RESTRICTED_RESIZABILITY';[application.remove(x) for x in list(application.findall('property')) if x.get(A('name'))==prop];ET.SubElement(application,'property',{A('name'):prop,A('value'):'true'})
ET.indent(tree);tree.write(m,encoding='utf-8',xml_declaration=True)
# Versioning and identity. Capacitor CLI normally substitutes namespace and applicationId.
g=android/'app/build.gradle';text=g.read_text();assert re.search(r'applicationId\s+["\']'+re.escape(app)+r'["\']',text);text,n=re.subn(r'(?m)^(\s*versionCode\s+)\d+\s*$',lambda m:m[1]+version,text,count=1);assert n==1;text,n=re.subn(r'(?m)^(\s*versionName\s+)["\'][^"\']+["\']\s*$',lambda m:m[1]+'"'+name+'"',text,count=1);assert n==1;g.write_text(text)
j=a/'java'/Path(*app.split('.'));assert (j/'MainActivity.java').exists(),j
for f in overlay.glob('*.java'):(j/f.name).write_text(f.read_text().replace('__APP_PACKAGE__',app))
res=a/'res';(res/'drawable').mkdir(exist_ok=True);shutil.copy(overlay/'glasslight_icon.xml',res/'drawable/glasslight_icon.xml')
(res/'xml').mkdir(exist_ok=True)
for rule_name in ('glasslight_backup_rules.xml','glasslight_data_extraction_rules.xml'):shutil.copy(overlay/rule_name,res/'xml'/rule_name)
# Style with no white launch flash. The native icon is an explicitly provisional QA mark.
for f in [res/'values/styles.xml',*res.glob('values-*/styles.xml')]:
 st=ET.parse(f);r=st.getroot()
 for style in r.findall('style'):
  n=style.get('name');items={i.get('name'):i for i in style.findall('item')}
  def item(key,value):
   i=items.get(key)
   if i is None:i=ET.SubElement(style,'item',{'name':key})
   i.text=value
  if n in ('AppTheme','AppTheme.NoActionBar'):
   item('android:windowBackground','#0E1430');item('android:colorBackground','#0E1430');item('android:windowLightStatusBar','false');item('android:windowLightNavigationBar','false')
  if n=='AppTheme.NoActionBarLaunch':
   item('android:background','#0E1430');item('windowSplashScreenBackground','#0E1430');item('windowSplashScreenAnimatedIcon','@drawable/glasslight_icon');item('postSplashScreenTheme','@style/AppTheme.NoActionBar')
 ET.indent(st);st.write(f,encoding='utf-8',xml_declaration=True)
# Keep QA's www byte-identical; only patch copied Android assets. Assert every exact anchor.
index=assets/'index.html';h=index.read_text();assert h.count('<head>')==1 and h.count('</body>')==1
main=next(f for f in (assets/'assets').glob('*.js') if 'function gl5ReadCandidates(store,key,validate)' in f.read_text());s=main.read_text();original=s
pairs=[('gl5ReadCandidates(localStorage,SAVE35,validSave35)','gl5ReadCandidates(GLNativeStore,SAVE35,validSave35)'),('GLP36Storage.commit(localStorage,SAVE35,','GLP36Storage.commit(GLNativeStore,SAVE35,'),('glP33ResetStorage(localStorage,fresh)','glP33ResetStorage(GLNativeStore,fresh)'),('localStorage.getItem(a5DailyStorage)','GLNativeStore.getItem(a5DailyStorage)'),('localStorage.setItem(a5DailyStorage,','GLNativeStore.setItem(a5DailyStorage,'),('localStorage.removeItem(SAVE35','GLNativeStore.removeItem(SAVE35'),("localStorage.setItem(SAVE35+'.new'","GLNativeStore.setItem(SAVE35+'.new'")]
counts=[1,2,1,1,1,0,0]
for (old,new),c in zip(pairs,counts):
 if old=='glP33ResetStorage(localStorage,fresh)':
  ff=[f for f in (assets/'assets').glob('*.js') if old in f.read_text()];assert len(ff)==1;tt=ff[0].read_text();assert tt.count(old)==c;ff[0].write_text(tt.replace(old,new));continue
 assert s.count(old)==c,(old,s.count(old),c);s=s.replace(old,new)
anchor="b=new Blob([raw],{type:'application/json'})";assert s.count(anchor)==1
# Replace the whole original function only; preserve the same snapshot/encoding and validation.
start=s.index('function export35(){');end=s.index('\nfunction settings35()',start)
assert anchor in s[start:end]
s=s[:start]+'''function export35(){persist35();const v=glP36Snapshot(),raw=GLP36Storage.encode(JSON.stringify(v),Math.max(1,glP36LastRecord?.revision||1));void window.Capacitor.Plugins.GlasslightFiles.exportBackup({text:raw}).then(r=>{if(r.saved&&!gl19PendingDialog)void gl19Dialog({title:GL34.t('dialogs.exportReady'),text:GL34.t('dialogs.exportReadyText'),info:true});}).catch(()=>{if(!gl19PendingDialog)void gl19Dialog({title:GL34.t('dialogs.exportFailed'),text:GL34.t('dialogs.exportFailedText'),info:true});});}'''+s[end:]
# Existing CSP is absent; constrain all WebView resource requests to the bundled origin.
assert 'Content-Security-Policy' not in h
csp="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'self' blob:"
h=h.replace('<head>',f'<head><meta http-equiv="Content-Security-Policy" content="{csp}"><script src="native-store.js"></script>',1).replace('</body>','<script src="native-runtime.js"></script></body>',1)
main.write_text(s);index.write_text(h)
for f in overlay.glob('*.js'):shutil.copy(f,assets/f.name)
# Keep dependency and native-source notices in application assets, not fake a completed licence audit.
shutil.copy(p/'THIRD_PARTY_NOTICES.md',assets/'THIRD_PARTY_NOTICES.md')
print('PASS Android overlay:',app,version,name,'native slots, local SAF export, back/haptics/audio lifecycle, offline manifest; requires actual Gradle and WebView verification')
