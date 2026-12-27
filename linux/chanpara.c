/* Chanpara for Linux: a GTK 4 app that shows the Chanpara screens in a native window.
 *
 * The app's page is built into this program (see chanpara.gresource.xml) and served at chanpara://app/index.html,
 * so it has its own address: saved data (IndexedDB) stays in ~/.local/share/chanpara and the online database works.
 * A newer version installed from Settings → Software update is kept in ~/.local/share/chanpara/update and wins over
 * the built-in one when its build number is higher.
 *
 * The page talks to this program through window.ChanparaNative (defined in BRIDGE_JS below): saving files to
 * Downloads/Chanpara, opening links in the browser or WhatsApp, copying, printing and installing updates.
 */
#include <gtk/gtk.h>
#include <glib/gstdio.h>
#include <webkit/webkit.h>
#include <string.h>
#include <stdlib.h>

#define APP_ID "com.chanpara.suite"
#define START_URI "chanpara://app/index.html"

static const char *BRIDGE_JS =
  "(() => {"
  "  const call = (cmd, ...args) => window.webkit.messageHandlers.chanpara.postMessage({ cmd, args });"
  "  window.ChanparaNative = { platform: 'linux',"
  "    saveFile: (name, mime, b64) => call('saveFile', name, mime, b64),"
  "    openUrl: url => call('openUrl', url),"
  "    copy: text => call('copy', text),"
  "    print: title => call('print', title),"
  "    appBuild: () => call('appBuild'),"
  "    installUpdate: (html, build) => call('installUpdate', html, String(build)),"
  "    updateOk: () => call('updateOk') };"
  "})();";

typedef struct {
  GtkApplicationWindow *win;
  WebKitWebView *view;
  char *data_dir;   /* ~/.local/share/chanpara */
} App;

static App app;

/* ---------- which version to show: the built-in one, or a newer one from Software update ---------- */
static long bundled_build(void) {
  GBytes *b = g_resources_lookup_data("/com/chanpara/suite/build.txt", 0, NULL);
  if (!b) return 0;
  gsize n; const char *s = g_bytes_get_data(b, &n);
  char buf[32] = {0}; memcpy(buf, s, MIN(n, sizeof buf - 1));
  g_bytes_unref(b);
  return atol(buf);
}

static char *update_path(const char *name) { return g_build_filename(app.data_dir, "update", name, NULL); }

static long installed_build(void) {
  g_autofree char *p = update_path("build.txt"), *s = NULL;
  return g_file_get_contents(p, &s, NULL, NULL) ? atol(s) : 0;
}

/* auto rollback: a new version counts its starts in update/trial until the page says it opened fine ("ok").
   Two starts without that and it is put aside, so the app goes back to the version it came with. */
static GBytes *page_bytes(void) {
  g_autofree char *p = update_path("index.html"), *tp = update_path("trial");
  if (installed_build() > bundled_build() && g_file_test(p, G_FILE_TEST_EXISTS)) {
    g_autofree char *trial = NULL;
    gboolean has = g_file_get_contents(tp, &trial, NULL, NULL);
    long tries = has ? atol(trial) : 0;
    if (!has || g_str_has_prefix(trial, "ok") || tries < 2) {
      if (has && !g_str_has_prefix(trial, "ok")) { g_autofree char *nx = g_strdup_printf("%ld", tries + 1); g_file_set_contents(tp, nx, -1, NULL); }
      char *s = NULL; gsize n = 0;
      if (g_file_get_contents(p, &s, &n, NULL)) return g_bytes_new_take(s, n);
    } else {
      g_autofree char *rp = update_path("rolledback"), *bp = update_path("build.txt"), *num = g_strdup_printf("%ld", installed_build());
      g_file_set_contents(rp, num, -1, NULL); g_remove(bp); g_remove(tp);
    }
  }
  return g_resources_lookup_data("/com/chanpara/suite/index.html", 0, NULL);
}

static void serve_scheme(WebKitURISchemeRequest *req, gpointer data) {
  const char *path = webkit_uri_scheme_request_get_path(req);
  if (g_strcmp0(path, "/index.html") != 0 && g_strcmp0(path, "/") != 0) {
    GError *e = g_error_new_literal(G_IO_ERROR, G_IO_ERROR_NOT_FOUND, "Not found");
    webkit_uri_scheme_request_finish_error(req, e); g_error_free(e); return;
  }
  GBytes *b = page_bytes();
  GInputStream *in = g_memory_input_stream_new_from_bytes(b);
  webkit_uri_scheme_request_finish(req, in, (gint64) g_bytes_get_size(b), "text/html");
  g_object_unref(in); g_bytes_unref(b);
}

/* ---------- what the page asks for ---------- */
static char *safe_name(const char *name) {
  char *s = g_strdup(name && *name ? name : "file");
  for (char *c = s; *c; c++) if (strchr("/\\:*?\"<>|", *c) || (unsigned char) *c < 32) *c = '_';
  if (!strcmp(s, ".") || !strcmp(s, "..")) { g_free(s); s = g_strdup("file"); }
  return s;
}

static gboolean save_file(const char *name, const char *b64) {
  const char *dl = g_get_user_special_dir(G_USER_DIRECTORY_DOWNLOAD);
  g_autofree char *dir = g_build_filename(dl ? dl : g_get_home_dir(), "Chanpara", NULL);
  if (g_mkdir_with_parents(dir, 0755) != 0) return FALSE;
  g_autofree char *fn = safe_name(name), *path = g_build_filename(dir, fn, NULL);
  gsize n = 0; g_autofree guchar *bytes = g_base64_decode(b64 ? b64 : "", &n);
  return g_file_set_contents(path, (const char *) bytes, (gssize) n, NULL);
}

static void open_url(const char *url) {
  if (!url || !*url) return;
  GtkUriLauncher *l = gtk_uri_launcher_new(url);
  gtk_uri_launcher_launch(l, GTK_WINDOW(app.win), NULL, NULL, NULL);
  g_object_unref(l);
}

static gboolean install_update(const char *html, const char *build) {
  g_autofree char *dir = g_build_filename(app.data_dir, "update", NULL);
  if (g_mkdir_with_parents(dir, 0755) != 0 || !html || !strstr(html, "APP_VER")) return FALSE;
  g_autofree char *page = update_path("index.html"), *num = update_path("build.txt");
  if (!g_file_set_contents(page, html, -1, NULL)) return FALSE;   /* written to a temporary file, then renamed */
  if (!g_file_set_contents(num, build ? build : "0", -1, NULL)) return FALSE;
  { g_autofree char *tp = update_path("trial"); g_file_set_contents(tp, "0", -1, NULL); }
  webkit_web_view_load_uri(app.view, START_URI);                   /* restart on the new version */
  return TRUE;
}

static char *arg_str(JSCValue *args, int i) {
  g_autoptr(JSCValue) v = jsc_value_object_get_property_at_index(args, i);
  return jsc_value_is_undefined(v) || jsc_value_is_null(v) ? NULL : jsc_value_to_string(v);
}

static gboolean on_message(WebKitUserContentManager *m, JSCValue *msg, WebKitScriptMessageReply *reply, gpointer data) {
  JSCContext *ctx = jsc_value_get_context(msg);
  g_autoptr(JSCValue) cmdv = jsc_value_object_get_property(msg, "cmd"), args = jsc_value_object_get_property(msg, "args");
  g_autofree char *cmd = jsc_value_to_string(cmdv);
  g_autoptr(JSCValue) result = NULL;

  if (!g_strcmp0(cmd, "saveFile")) {
    g_autofree char *name = arg_str(args, 0), *b64 = arg_str(args, 2);
    result = jsc_value_new_boolean(ctx, save_file(name, b64));
  } else if (!g_strcmp0(cmd, "openUrl")) {
    g_autofree char *url = arg_str(args, 0); open_url(url);
  } else if (!g_strcmp0(cmd, "copy")) {
    g_autofree char *text = arg_str(args, 0);
    gdk_clipboard_set_text(gtk_widget_get_clipboard(GTK_WIDGET(app.win)), text ? text : "");
  } else if (!g_strcmp0(cmd, "print")) {
    WebKitPrintOperation *op = webkit_print_operation_new(app.view);
    webkit_print_operation_run_dialog(op, GTK_WINDOW(app.win));
    g_object_unref(op);
  } else if (!g_strcmp0(cmd, "appBuild")) {
    result = jsc_value_new_number(ctx, (double) bundled_build());
  } else if (!g_strcmp0(cmd, "installUpdate")) {
    g_autofree char *html = arg_str(args, 0), *build = arg_str(args, 1);
    result = jsc_value_new_boolean(ctx, install_update(html, build));
  } else if (!g_strcmp0(cmd, "updateOk")) {   /* the page opened fine: keep this version; tell it if an earlier one was put aside */
    g_autofree char *tp = update_path("trial"), *rp = update_path("rolledback"), *r = NULL;
    if (g_file_test(tp, G_FILE_TEST_EXISTS)) g_file_set_contents(tp, "ok", -1, NULL);
    long rolled = g_file_get_contents(rp, &r, NULL, NULL) ? atol(r) : 0; g_remove(rp);
    result = jsc_value_new_number(ctx, (double) rolled);
  } else if (!g_strcmp0(cmd, "selftestDone") && g_getenv("CHANPARA_SELFTEST")) {  /* used only by tests/linux */
    g_autofree char *out = arg_str(args, 0);
    g_print("SELFTEST %s\n", out ? out : "{}");
    g_application_quit(G_APPLICATION(gtk_window_get_application(GTK_WINDOW(app.win))));
  }
  webkit_script_message_reply_return_value(reply, result ? result : jsc_value_new_undefined(ctx));
  return TRUE;
}

/* links to websites, WhatsApp, phone numbers and email open outside the app */
static gboolean on_decide_policy(WebKitWebView *v, WebKitPolicyDecision *d, WebKitPolicyDecisionType type, gpointer data) {
  if (type != WEBKIT_POLICY_DECISION_TYPE_NAVIGATION_ACTION && type != WEBKIT_POLICY_DECISION_TYPE_NEW_WINDOW_ACTION) return FALSE;
  WebKitNavigationAction *a = webkit_navigation_policy_decision_get_navigation_action(WEBKIT_NAVIGATION_POLICY_DECISION(d));
  const char *uri = webkit_uri_request_get_uri(webkit_navigation_action_get_request(a));
  if (g_str_has_prefix(uri, "chanpara:") || g_str_has_prefix(uri, "blob:") || g_str_has_prefix(uri, "data:") || g_str_has_prefix(uri, "about:")) {
    if (type == WEBKIT_POLICY_DECISION_TYPE_NEW_WINDOW_ACTION) { webkit_policy_decision_ignore(d); return TRUE; }
    return FALSE;
  }
  open_url(uri);
  webkit_policy_decision_ignore(d);
  return TRUE;
}

static void zoom(GSimpleAction *a, GVariant *p, gpointer data) {
  const char *how = g_variant_get_string(p, NULL); double z = webkit_web_view_get_zoom_level(app.view);
  webkit_web_view_set_zoom_level(app.view, !strcmp(how, "in") ? MIN(z + .1, 2.0) : !strcmp(how, "out") ? MAX(z - .1, .6) : 1.0);
}

/* only for tests: run the checks in tests/linux/selftest.js once the page has loaded */
static void maybe_selftest(WebKitUserContentManager *ucm) {
  const char *f = g_getenv("CHANPARA_SELFTEST"); g_autofree char *js = NULL;
  if (!f || !g_file_get_contents(f, &js, NULL, NULL)) return;
  WebKitUserScript *s = webkit_user_script_new(js, WEBKIT_USER_CONTENT_INJECT_TOP_FRAME, WEBKIT_USER_SCRIPT_INJECT_AT_DOCUMENT_END, NULL, NULL);
  webkit_user_content_manager_add_script(ucm, s); webkit_user_script_unref(s);
}

static void activate(GtkApplication *gapp, gpointer data) {
  if (app.win) { gtk_window_present(GTK_WINDOW(app.win)); return; }   /* opening it twice shows the open window */

  app.data_dir = g_build_filename(g_getenv("CHANPARA_DATA") ? g_getenv("CHANPARA_DATA") : g_get_user_data_dir(), g_getenv("CHANPARA_DATA") ? "" : "chanpara", NULL);
  g_mkdir_with_parents(app.data_dir, 0700);
  g_autofree char *cache = g_build_filename(app.data_dir, "cache", NULL);
  WebKitNetworkSession *session = webkit_network_session_new(app.data_dir, cache);

  WebKitWebContext *ctx = webkit_web_context_new();
  webkit_web_context_register_uri_scheme(ctx, "chanpara", serve_scheme, NULL, NULL);
  WebKitSecurityManager *sec = webkit_web_context_get_security_manager(ctx);
  webkit_security_manager_register_uri_scheme_as_secure(sec, "chanpara");
  webkit_security_manager_register_uri_scheme_as_cors_enabled(sec, "chanpara");

  WebKitUserContentManager *ucm = webkit_user_content_manager_new();
  webkit_user_content_manager_register_script_message_handler_with_reply(ucm, "chanpara", NULL);
  g_signal_connect(ucm, "script-message-with-reply-received::chanpara", G_CALLBACK(on_message), NULL);
  WebKitUserScript *bridge = webkit_user_script_new(BRIDGE_JS, WEBKIT_USER_CONTENT_INJECT_TOP_FRAME, WEBKIT_USER_SCRIPT_INJECT_AT_DOCUMENT_START, NULL, NULL);
  webkit_user_content_manager_add_script(ucm, bridge); webkit_user_script_unref(bridge);
  maybe_selftest(ucm);

  app.view = WEBKIT_WEB_VIEW(g_object_new(WEBKIT_TYPE_WEB_VIEW, "web-context", ctx, "network-session", session, "user-content-manager", ucm, NULL));
  WebKitSettings *st = webkit_web_view_get_settings(app.view);
  webkit_settings_set_enable_developer_extras(st, g_getenv("CHANPARA_DEV") != NULL);
  webkit_settings_set_javascript_can_access_clipboard(st, TRUE);
  webkit_settings_set_enable_back_forward_navigation_gestures(st, FALSE);
  GdkRGBA bg = { 0.059, 0.067, 0.075, 1 };   /* the app's dark background, so the window never flashes white */
  webkit_web_view_set_background_color(app.view, &bg);
  g_signal_connect(app.view, "decide-policy", G_CALLBACK(on_decide_policy), NULL);

  app.win = GTK_APPLICATION_WINDOW(gtk_application_window_new(gapp));
  gtk_window_set_title(GTK_WINDOW(app.win), "Chanpara");
  gtk_window_set_icon_name(GTK_WINDOW(app.win), APP_ID);
  gtk_window_set_default_size(GTK_WINDOW(app.win), 1360, 860);
  gtk_window_set_child(GTK_WINDOW(app.win), GTK_WIDGET(app.view));

  GSimpleAction *z = g_simple_action_new("zoom", G_VARIANT_TYPE_STRING);
  g_signal_connect(z, "activate", G_CALLBACK(zoom), NULL);
  g_action_map_add_action(G_ACTION_MAP(gapp), G_ACTION(z));
  gtk_application_set_accels_for_action(gapp, "app.zoom::in", (const char *[]) { "<Control>plus", "<Control>equal", NULL });
  gtk_application_set_accels_for_action(gapp, "app.zoom::out", (const char *[]) { "<Control>minus", NULL });
  gtk_application_set_accels_for_action(gapp, "app.zoom::reset", (const char *[]) { "<Control>0", NULL });

  webkit_web_view_load_uri(app.view, START_URI);
  gtk_window_present(GTK_WINDOW(app.win));
}

static void quit(GSimpleAction *a, GVariant *p, gpointer gapp) { g_application_quit(G_APPLICATION(gapp)); }

int main(int argc, char **argv) {
  g_set_prgname(APP_ID);
  GtkApplication *gapp = gtk_application_new(APP_ID, G_APPLICATION_DEFAULT_FLAGS);
  GSimpleAction *q = g_simple_action_new("quit", NULL);
  g_signal_connect(q, "activate", G_CALLBACK(quit), gapp);
  g_action_map_add_action(G_ACTION_MAP(gapp), G_ACTION(q));
  gtk_application_set_accels_for_action(gapp, "app.quit", (const char *[]) { "<Control>q", NULL });
  g_signal_connect(gapp, "activate", G_CALLBACK(activate), NULL);
  int r = g_application_run(G_APPLICATION(gapp), argc, argv);
  g_object_unref(gapp);
  return r;
}
