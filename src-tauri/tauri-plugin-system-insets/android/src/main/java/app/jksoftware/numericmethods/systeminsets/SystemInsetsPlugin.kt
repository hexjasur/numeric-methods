package app.jksoftware.numericmethods.systeminsets

import android.app.Activity
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Plugin

/**
 * The Tauri activity calls enableEdgeToEdge(), so the WebView is laid out under
 * the status bar and navigation bar. Instead of relying on CSS env(), this plugin
 * reads the system-bar and display-cutout insets from WindowInsetsCompat and pads
 * the WebView's container by them. The insets are consumed here, so the WebView
 * never receives them and does not add a second offset.
 */
@TauriPlugin
class SystemInsetsPlugin(private val activity: Activity) : Plugin(activity) {
    override fun load(webView: WebView) {
        val host: View = (webView.parent as? ViewGroup) ?: webView
        ViewCompat.setOnApplyWindowInsetsListener(host) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        ViewCompat.requestApplyInsets(host)
    }
}
