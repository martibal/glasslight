"""Single source of truth for application identity before any Gradle/Capacitor work."""
import json, re, sys
from pathlib import Path
PLACEHOLDER = '[DIN APP-ID, f.eks. no.dittfirma.glasslight]'
EXAMPLES = {PLACEHOLDER, 'no.dittfirma.glasslight'}

def validate(app):
    if not isinstance(app, str) or app in EXAMPLES or not re.fullmatch(r'[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}', app):
        raise ValueError('Replace the appId placeholder with your chosen final application ID (at least three lowercase segments).')
    return app

if __name__ == '__main__':
    cfg=json.loads((Path(__file__).resolve().parents[1]/'capacitor.config.json').read_text())
    app=validate(cfg['appId'])
    if len(sys.argv)>1 and sys.argv[1]!=app:raise SystemExit('Application ID not confirmed: input must exactly match capacitor.config.json')
    print('Application ID validated:',app)
