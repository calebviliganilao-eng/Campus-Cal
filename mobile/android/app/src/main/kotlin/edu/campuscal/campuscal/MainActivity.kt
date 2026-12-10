package edu.campuscal.campuscal

import io.flutter.embedding.android.FlutterActivity
import android.os.Bundle

class MainActivity : FlutterActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        val mode = getSharedPreferences("FlutterSharedPreferences", MODE_PRIVATE)
            .getString("flutter.theme_mode", "system")
        if (mode == "dark") setTheme(R.style.LaunchThemeDark)
        if (mode == "light") setTheme(R.style.LaunchThemeLight)
        super.onCreate(savedInstanceState)
        when (mode) {
            "dark" -> window.setBackgroundDrawableResource(R.drawable.launch_background_dark)
            "light" -> window.setBackgroundDrawableResource(R.drawable.launch_background)
        }
    }
}
