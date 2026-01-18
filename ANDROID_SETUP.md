# Configuración Android para BodeStat

## Requisitos del Sistema

- **Node.js**: 18.x o superior (https://nodejs.org)
- **Git**: Instalado y configurado (https://git-scm.com)
- **Android Studio**: Ladybug (2024.2.1) o superior
- **JDK**: 17 (NO usar Java 21 para evitar incompatibilidades)
- **Gradle**: 8.7 (incluido en el proyecto)
- **AGP**: 8.5.2

## PASO 1: Exportar desde Lovable a GitHub

1. En Lovable, haz clic en el botón **"Export to GitHub"** (icono de GitHub arriba a la derecha)
2. Conecta tu cuenta de GitHub si no lo has hecho
3. Crea un nuevo repositorio o selecciona uno existente
4. Espera a que la exportación complete

## PASO 2: Clonar el Proyecto (NO descargar ZIP)

**IMPORTANTE**: NO uses "Download ZIP" desde GitHub. Debes usar `git clone`:

```bash
# Abre PowerShell o Terminal y ejecuta:
git clone https://github.com/TU_USUARIO/TU_REPOSITORIO.git

# Entra a la carpeta del proyecto
cd TU_REPOSITORIO
```

Si descargaste ZIP y ves error "ENOENT package.json", elimina esa carpeta y usa `git clone`.

## PASO 3: Instalar Dependencias

```bash
# Verificar que estás en la carpeta correcta (debe mostrar package.json)
dir
# o en Mac/Linux: ls

# Instalar dependencias
npm install
```

## PASO 4: Configurar Android

```bash
# Agregar plataforma Android
npx cap add android

# Build del proyecto web
npm run build

# Sincronizar con Android
npx cap sync android
```

## Abrir en Android Studio

```bash
# Opción 1: Comando
npx cap open android

# Opción 2: Manual
# Abre Android Studio → Open → selecciona la carpeta 'android/'
```

## Configurar JDK 17 en Android Studio

1. **File → Settings → Build, Execution, Deployment → Build Tools → Gradle**
2. En "Gradle JDK", seleccionar: `jbr-17` o `JDK 17`
3. Click "Apply" y "OK"
4. **File → Sync Project with Gradle Files**

## Sincronización Después de Cambios

Cada vez que hagas `git pull` o cambies código:

```bash
npm run build
npx cap sync android
```

## Generar APK Debug

```bash
# Desde la raíz del proyecto
cd android
./gradlew assembleDebug

# El APK estará en:
# android/app/build/outputs/apk/debug/app-debug.apk
```

## Generar APK Release (Firmado)

```bash
cd android
./gradlew assembleRelease

# Nota: Necesitarás configurar signing en android/app/build.gradle
```

## Ejecutar en Dispositivo/Emulador

```bash
# Con dispositivo conectado o emulador activo
npx cap run android

# O desde Android Studio: Run → Run 'app'
```

## AndroidManifest.xml - Permisos Requeridos

El archivo `android/app/src/main/AndroidManifest.xml` debe contener:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    
    <!-- Permisos para Notificaciones -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    
    <!-- Internet (requerido para la app) -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:icon="@mipmap/ic_launcher"
        android:theme="@style/AppTheme"
        android:usesCleartextTraffic="true">
        
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode">
            
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            
            <!-- Deep Link para Resume Workout -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data 
                    android:scheme="bodestat" 
                    android:host="workout" 
                    android:pathPrefix="/resume" />
            </intent-filter>
            
            <!-- Deep Link para OAuth Callback -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data 
                    android:scheme="bodestat" 
                    android:host="auth" 
                    android:pathPrefix="/callback" />
            </intent-filter>
            
        </activity>
    </application>
</manifest>
```

## Versiones de Build (Referencia)

| Componente | Versión |
|------------|---------|
| Gradle Wrapper | 8.7 |
| Android Gradle Plugin (AGP) | 8.5.2 |
| Kotlin | 1.9.24 |
| compileSdk | 34 |
| targetSdk | 34 |
| minSdk | 23 |
| Java | 17 |

## Troubleshooting

### Error: "Unsupported class file major version 65"
- Causa: Estás usando Java 21 en lugar de Java 17
- Solución: Configurar JDK 17 en Android Studio (ver sección arriba)

### Error: "Could not resolve com.android.tools.build:gradle"
```bash
# Limpiar cache de Gradle
cd android
./gradlew clean
./gradlew --refresh-dependencies
```

### Error de sincronización de Capacitor
```bash
# Regenerar proyecto Android
rm -rf android
npx cap add android
npm run build
npx cap sync android
```

### Notificaciones no aparecen
1. Verifica POST_NOTIFICATIONS en el manifest
2. En Android 13+, el usuario debe aceptar el permiso manualmente
3. Revisa Configuración > Apps > BodeStat > Permisos

### App se cierra al abrir
1. Revisa el Logcat en Android Studio para ver el error
2. Asegúrate de que `npm run build` completó sin errores
3. Ejecuta `npx cap sync android` nuevamente

### Deep link no funciona
```bash
# Probar deep link manualmente
adb shell am start -W -a android.intent.action.VIEW -d "bodestat://workout/resume"
```
