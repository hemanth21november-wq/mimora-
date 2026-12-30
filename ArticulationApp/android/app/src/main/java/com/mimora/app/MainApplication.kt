package com.mimora.app

import android.app.Application
import android.app.UiModeManager
import android.os.Build
import androidx.appcompat.app.AppCompatDelegate
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(GoogleSignInPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    // The app has a light design only, so system bars must not follow the phone's dark mode.
    AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_NO)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      // Remembered by Android, so the window shown before the app starts is light too.
      getSystemService(UiModeManager::class.java).setApplicationNightMode(UiModeManager.MODE_NIGHT_NO)
    }
    loadReactNative(this)
  }
}
