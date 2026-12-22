# Builds the signed app: android\app\build\outputs\apk\release\app-release.apk
$env:JAVA_HOME = 'C:\Dev\android\jdk'
$env:ANDROID_HOME = 'C:\Dev\android\sdk'
& 'C:\Dev\android\gradle\bin\gradle.bat' -p $PSScriptRoot --console=plain -q :app:assembleRelease
exit $LASTEXITCODE
