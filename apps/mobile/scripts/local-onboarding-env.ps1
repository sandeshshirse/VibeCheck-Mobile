# Dot-source this file in the terminal running Metro. Never alters .env.local.
param([string]$EmulatorHost = '127.0.0.1')
$env:EXPO_PUBLIC_FIREBASE_MODE = 'emulator'
$env:EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'demo-vibecheck-local'
$env:EXPO_PUBLIC_FIREBASE_EMULATOR_HOST = $EmulatorHost
$env:EXPO_PUBLIC_FIREBASE_API_KEY = 'demo-local-api-key'
$env:EXPO_PUBLIC_FIREBASE_APP_ID = '1:000000000000:web:localdemo'
$env:EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN = 'demo-vibecheck-local.firebaseapp.com'
$env:EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET = 'demo-vibecheck-local.appspot.com'
$env:EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '000000000000'
$env:EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = ''
$env:DEBUG = ''
