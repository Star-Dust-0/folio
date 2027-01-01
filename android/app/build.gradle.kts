import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val repoRoot: File = rootProject.projectDir.parentFile
val folioVersion: String = (findProperty("folioVersion") as String?)?.takeIf { it.isNotBlank() } ?: "1.0.0"

fun parseVersionCode(version: String): Int {
    val parts = version.split('.').mapNotNull { it.toIntOrNull() }
    val major = parts.getOrElse(0) { 1 }
    val minor = parts.getOrElse(1) { 0 }
    val patch = parts.getOrElse(2) { 0 }
    return (major * 10000 + minor * 100 + patch).coerceAtLeast(1)
}

val generatedWebAssetsDir = layout.buildDirectory.dir("generated/webAssets")
val generatedAppIconsDir = layout.buildDirectory.dir("generated/appIconsRes")

val syncWebAssets = tasks.register<Sync>("syncWebAssets") {
    into(generatedWebAssetsDir)
    into("web") {
        from(repoRoot) {
            include(
                "*.html",
                "*.webmanifest",
                "*.txt",
                "*.pdf",
                "*.woff2",
                "assets/**",
                "css/**",
                "dict/**",
                "fonts/**",
                "icons/**",
                "js/**",
                "vendor/**",
            )
            exclude(
                "sw.js",
                "server.mjs",
                "server.py",
                "Start Folio.*",
                "make-cert.sh",
                "start.sh",
                "desktop/**",
                "android/**",
                "__pycache__/**",
                ".git/**",
                ".github/**",
            )
        }
    }
}

val syncAppIcons = tasks.register<Sync>("syncAppIcons") {
    into(generatedAppIconsDir)
    into("drawable-nodpi") {
        from(File(repoRoot, "icons/icon-512.png")) {
            rename { "ic_launcher_foreground.png" }
        }
    }
    into("mipmap-xxxhdpi") {
        from(File(repoRoot, "icons/icon-192.png")) {
            rename { "ic_launcher.png" }
        }
        from(File(repoRoot, "icons/icon-192.png")) {
            rename { "ic_launcher_round.png" }
        }
    }
}

val keystorePath: String? = System.getenv("ANDROID_KEYSTORE_PATH")?.takeIf { it.isNotBlank() && File(it).isFile }
val keystorePassword: String? = System.getenv("ANDROID_KEYSTORE_PASSWORD")?.takeIf { it.isNotBlank() }
val keyAliasEnv: String? = System.getenv("ANDROID_KEY_ALIAS")?.takeIf { it.isNotBlank() }
val keyPasswordEnv: String? = System.getenv("ANDROID_KEY_PASSWORD")?.takeIf { it.isNotBlank() }
val hasReleaseSigning = keystorePath != null && keystorePassword != null && keyAliasEnv != null && keyPasswordEnv != null

android {
    namespace = "io.github.sun685.folio"
    compileSdk = 35

    defaultConfig {
        // Matches desktop/electron-builder.yml appId so this copy installs beside upstream, never over it.
        applicationId = "io.github.sun685.folio"
        minSdk = 24
        targetSdk = 35
        versionCode = parseVersionCode(folioVersion)
        versionName = folioVersion
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = File(keystorePath!!)
                storePassword = keystorePassword
                keyAlias = keyAliasEnv
                keyPassword = keyPasswordEnv
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            // Uses the repository's release keystore when secrets are set; otherwise falls back to debug signing
            // so a freshly merged workflow still produces an installable APK out of the box.
            signingConfig = if (hasReleaseSigning) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
        debug {
            isMinifyEnabled = false
        }
    }

    sourceSets["main"].assets.srcDir(generatedWebAssetsDir.get().asFile)
    sourceSets["main"].res.srcDir(generatedAppIconsDir.get().asFile)

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.core:core-ktx:1.13.1")
}

tasks.register<Copy>("distReleaseApk") {
    dependsOn("assembleRelease")
    from(layout.buildDirectory.dir("outputs/apk/release")) {
        include("app-release.apk")
        rename { "Folio-$folioVersion-android.apk" }
    }
    into(File(rootProject.projectDir, "dist"))
}

tasks.configureEach {
    if (name != "syncWebAssets" && name != "syncAppIcons") {
        if (
            name == "preBuild" ||
            name.contains("Asset") ||
            name.contains("Res") ||
            name.contains("SourceSetPaths") ||
            name.contains("Manifest") ||
            name.contains("Lint")
        ) {
            dependsOn(syncWebAssets, syncAppIcons)
        }
    }
}
