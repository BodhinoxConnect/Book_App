import java.util.Properties

plugins { id("com.android.application") }

// The signing key stays outside the repository. Every update needs the same key.
val key = Properties().apply { file(System.getenv("MY_BOOKS_KEY") ?: "C:/Dev/android/key/keystore.properties").inputStream().use { load(it) } }

android {
    namespace = "com.bodhinoxconnect.mybooks"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.bodhinoxconnect.mybooks"
        minSdk = 26
        targetSdk = 36
        versionCode = 2
        versionName = "1.1"
    }
    signingConfigs {
        create("release") {
            storeFile = file(key.getProperty("storeFile"))
            storePassword = key.getProperty("storePassword")
            keyAlias = key.getProperty("keyAlias")
            keyPassword = key.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName("release")
        }
    }
}

dependencies { implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.8.0") }
