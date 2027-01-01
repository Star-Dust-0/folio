# Keep WebView JavascriptInterface methods
-keepclassmembers class io.github.sun685.folio.MainActivity$FolioBridge {
    @android.webkit.JavascriptInterface <methods>;
}
