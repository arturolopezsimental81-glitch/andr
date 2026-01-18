# Android Permissions Template

After running `npx cap add android`, add these permissions to:
`android/app/src/main/AndroidManifest.xml`

## Required Permissions

Add inside `<manifest>` tag, before `<application>`:

```xml
<!-- ============================================ -->
<!-- NOTIFICATIONS -->
<!-- ============================================ -->
<!-- Required for Android 13+ to show notifications -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<!-- For foreground services (workout tracking, timers) -->
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />

<!-- Wake device for scheduled notifications -->
<uses-permission android:name="android.permission.WAKE_LOCK" />

<!-- Vibration for notifications -->
<uses-permission android:name="android.permission.VIBRATE" />

<!-- Reschedule notifications after device reboot -->
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

<!-- ============================================ -->
<!-- CAMERA / BODY SCAN -->
<!-- ============================================ -->
<!-- Camera access for body scan feature -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-feature android:name="android.hardware.camera" android:required="false" />
<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />

<!-- Media access for saving/loading body scan images -->
<!-- Android 13+ (API 33+) -->
<uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
<!-- Fallback for Android 12 and below -->
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />

<!-- ============================================ -->
<!-- NETWORK (usually already included) -->
<!-- ============================================ -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```

## Application Configuration

Add/update inside `<application>` tag:

```xml
<application
    android:allowBackup="true"
    android:icon="@mipmap/ic_launcher"
    android:label="@string/app_name"
    android:roundIcon="@mipmap/ic_launcher_round"
    android:supportsRtl="true"
    android:theme="@style/AppTheme"
    android:usesCleartextTraffic="true">

    <!-- Default notification icon (create this drawable) -->
    <meta-data
        android:name="com.google.firebase.messaging.default_notification_icon"
        android:resource="@drawable/ic_stat_icon" />
    
    <!-- Default notification color -->
    <meta-data
        android:name="com.google.firebase.messaging.default_notification_color"
        android:resource="@color/notification_color" />

    <!-- Boot receiver for rescheduling notifications -->
    <receiver android:name="com.capacitorjs.plugins.localnotifications.LocalNotificationRestoreReceiver"
        android:exported="false">
        <intent-filter>
            <action android:name="android.intent.action.BOOT_COMPLETED" />
        </intent-filter>
    </receiver>

    <!-- ... existing activity configuration ... -->
</application>
```

## Create Notification Icon

Create a notification icon at:
- `android/app/src/main/res/drawable/ic_stat_icon.xml`

Simple icon example:
```xml
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M12,2C6.48,2 2,6.48 2,12s4.48,10 10,10 10,-4.48 10,-10S17.52,2 12,2zM12,20c-4.41,0 -8,-3.59 -8,-8s3.59,-8 8,-8 8,3.59 8,8 -3.59,8 -8,8z"/>
</vector>
```

## Create Notification Color Resource

Create at `android/app/src/main/res/values/colors.xml`:
```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="notification_color">#22C55E</color>
</resources>
```

## Notes

- **SCHEDULE_EXACT_ALARM**: Not included by default as it requires special user permission on Android 12+. Only add if precise alarm timing is critical.
- **Camera permission**: Will prompt user at runtime when Body Scan is accessed.
- **Notification permission**: Will prompt user at runtime on Android 13+.
- All permissions are requested at runtime by the app, these manifest entries just declare capability.
