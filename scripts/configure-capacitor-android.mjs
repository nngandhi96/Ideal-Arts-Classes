import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

const deepLinkFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.idealartsclasses.app" android:host="auth" android:pathPrefix="/callback" />
            </intent-filter>`;

if (!manifest.includes('com.idealartsclasses.app')) {
  manifest = manifest.replace('</activity>', `${deepLinkFilter}\n        </activity>`);
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

const appBuildGradlePath = path.join('android', 'app', 'build.gradle');
let gradle = fs.readFileSync(appBuildGradlePath, 'utf8');

const versionCode = process.env.VERSION_CODE || '1';
const versionName = process.env.VERSION_NAME || '1.0.0';

gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);

if (!gradle.includes('signingConfigs')) {
  const signingBlock = `
    signingConfigs {
        release {
            storeFile file("../../android.keystore")
            storePassword System.getenv("KEYSTORE_PASSWORD") ?: "IdealArts2026!"
            keyAlias System.getenv("KEY_ALIAS") ?: "idealarts"
            keyPassword System.getenv("KEY_PASSWORD") ?: "IdealArts2026!"
        }
    }
    buildTypes {`;
  gradle = gradle.replace('buildTypes {', signingBlock);
  gradle = gradle.replace(
    /buildTypes\s*\{\s*release\s*\{/,
    'buildTypes {\n        release {\n            signingConfig signingConfigs.release'
  );
}

fs.writeFileSync(appBuildGradlePath, gradle, 'utf8');

// Copy app icons to mipmap folders
const iconSizes = [
  ['public/icon-192.png', 'android/app/src/main/res/mipmap-xhdpi/ic_launcher.png'],
  ['public/icon-192.png', 'android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png'],
  ['public/icon-512.png', 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'],
  ['public/icon-512.png', 'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png']
];

for (const [src, dest] of iconSizes) {
  if (fs.existsSync(src)) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

console.log('Configured Capacitor Android manifest, signing, and icons successfully.');
