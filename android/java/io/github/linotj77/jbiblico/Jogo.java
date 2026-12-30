package io.github.linotj77.jbiblico;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;

/** Abre o jogo que vem dentro do aplicativo. Os arquivos saem de assets/jogo, mas com o endereço do site,
    para que as salas, o ranking e os links de convite funcionem igual. */
public class Jogo extends Activity {
  static final String SITE = "https://linotj77.github.io/jbiblico/";
  private WebView tela;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    tela = new WebView(this);
    tela.setBackgroundColor(0xff3b1546);
    WebSettings s = tela.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setUserAgentString(s.getUserAgentString() + " SabeDizerApp/" + versao());
    tela.addJavascriptInterface(new Ponte(), "AppSD");
    tela.setWebViewClient(new Cliente());
    setContentView(tela);
    tela.loadUrl(SITE + convite(getIntent()));
  }

  private int versao() {
    try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
  }

  /** "#sala-CODIGO" quando o aplicativo foi aberto por um link de convite; senão, vazio. */
  private static String convite(Intent i) {
    Uri u = i == null ? null : i.getData();
    String f = u == null ? null : u.getFragment();
    return f != null && f.matches("sala-[A-Za-z0-9]{6}") ? "#" + f : "";
  }

  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    String c = convite(i);
    if (!c.isEmpty()) tela.evaluateJavascript("location.hash='" + c + "'", null);
  }

  @Override public void onBackPressed() {
    tela.evaluateJavascript("self.noInicio?noInicio():true", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) {
        if (!"false".equals(v)) { moveTaskToBack(true); return; }
        if (isFinishing()) return;
        new AlertDialog.Builder(Jogo.this).setMessage("Voltar ao início? Se houver uma partida, você sai dela.")
          .setNegativeButton("Continuar", null)
          .setPositiveButton("Voltar ao início", new DialogInterface.OnClickListener() {
            @Override public void onClick(DialogInterface d, int w) { tela.evaluateJavascript("vaiInicio()", null); }
          }).show();
      }
    });
  }

  @Override protected void onDestroy() { tela.destroy(); super.onDestroy(); }

  private class Ponte {
    @JavascriptInterface public void copia(final String t) {
      runOnUiThread(new Runnable() {
        @Override public void run() {
          ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Convite", t));
        }
      });
    }
  }

  private class Cliente extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      String u = r.getUrl().buildUpon().clearQuery().fragment(null).build().toString();
      if (!u.startsWith(SITE)) return null;
      String a = u.substring(SITE.length());
      if (a.isEmpty()) a = "index.html";
      try {
        return new WebResourceResponse(tipo(a), a.endsWith(".png") || a.endsWith(".woff2") ? null : "utf-8", getAssets().open("jogo/" + a));
      } catch (IOException e) { return null; }
    }

    @SuppressWarnings("deprecation")
    @Override public boolean shouldOverrideUrlLoading(WebView v, String u) {
      if (u.equals(SITE) || u.startsWith(SITE + "#")) return false;
      if (u.startsWith("https://")) try {
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u)).addCategory(Intent.CATEGORY_BROWSABLE));
      } catch (Exception e) { /* nenhum aplicativo abre este link */ }
      return true;
    }
  }

  private static String tipo(String a) {
    if (a.endsWith(".html")) return "text/html";
    if (a.endsWith(".js")) return "text/javascript";
    if (a.endsWith(".png")) return "image/png";
    if (a.endsWith(".woff2")) return "font/woff2";
    return "application/json";
  }
}
