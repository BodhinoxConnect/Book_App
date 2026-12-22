# Builds the signed app for a phone (app\build\outputs\apk\release\app-release.apk)
# and the file for Google Play (app\build\outputs\bundle\release\app-release.aab).
$env:JAVA_HOME = 'C:\Dev\android\jdk'
$env:ANDROID_HOME = 'C:\Dev\android\sdk'
& 'C:\Dev\android\gradle\bin\gradle.bat' -p $PSScriptRoot --console=plain -q :app:assembleRelease :app:bundleRelease
exit $LASTEXITCODE
