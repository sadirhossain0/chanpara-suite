// Chanpara for Mac: a native AppKit app that shows the Chanpara screens in a WKWebView.
//
// The app's page ships inside the app (Contents/Resources/index.html) and is served at chanpara://app/index.html, so it
// has its own address: saved data (IndexedDB) stays on this Mac and the online database works. A newer version installed
// from Settings → Software update is kept in ~/Library/Application Support/Chanpara/update and wins when its build is higher.
//
// The page talks to this app through window.ChanparaNative (see bridgeJS): saving files to Downloads/Chanpara, opening
// links in the browser or WhatsApp, copying, printing, picking photos and installing updates.
import Cocoa
import WebKit

let startURL = URL(string: "chanpara://app/index.html")!

let bridgeJS = """
(() => {
  const call = (cmd, ...args) => window.webkit.messageHandlers.chanpara.postMessage({ cmd, args });
  window.ChanparaNative = { platform: 'mac',
    saveFile: (name, mime, b64) => call('saveFile', name, mime, b64),
    openUrl: url => call('openUrl', url),
    copy: text => call('copy', text),
    print: title => call('print', title),
    appBuild: () => call('appBuild'),
    installUpdate: (html, build) => call('installUpdate', html, String(build)),
    updateOk: () => call('updateOk') };
})();
"""

/* ---------- which version to show: the one inside the app, or a newer one from Software update ---------- */
enum Store {
    static let dataDir: URL = {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Chanpara", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }()
    static var updateDir: URL { dataDir.appendingPathComponent("update", isDirectory: true) }

    static func number(at url: URL?) -> Int {
        guard let url = url, let s = try? String(contentsOf: url, encoding: .utf8) else { return 0 }
        return Int(s.trimmingCharacters(in: .whitespacesAndNewlines)) ?? 0
    }
    static var bundledBuild: Int { number(at: Bundle.main.url(forResource: "build", withExtension: "txt")) }
    static var installedBuild: Int { number(at: updateDir.appendingPathComponent("build.txt")) }

    /* auto rollback: a new version counts its starts in update/trial until the page says it opened fine ("ok").
       Two starts without that and it is put aside, so the app goes back to the version it came with. */
    static var trialFile: URL { updateDir.appendingPathComponent("trial") }
    static var rolledFile: URL { updateDir.appendingPathComponent("rolledback") }
    static func text(_ u: URL) -> String { ((try? String(contentsOf: u, encoding: .utf8)) ?? "").trimmingCharacters(in: .whitespacesAndNewlines) }
    static func page() -> Data? {
        let updated = updateDir.appendingPathComponent("index.html")
        if installedBuild > bundledBuild, let d = try? Data(contentsOf: updated) {
            let trial = text(trialFile)
            if trial == "ok" || trial.isEmpty && !FileManager.default.fileExists(atPath: trialFile.path) { return d }
            let n = Int(trial) ?? 0
            if n < 2 { try? String(n + 1).write(to: trialFile, atomically: true, encoding: .utf8); return d }
            try? String(installedBuild).write(to: rolledFile, atomically: true, encoding: .utf8)
            try? FileManager.default.removeItem(at: updateDir.appendingPathComponent("build.txt"))
            try? FileManager.default.removeItem(at: trialFile)
        }
        guard let url = Bundle.main.url(forResource: "index", withExtension: "html") else { return nil }
        return try? Data(contentsOf: url)
    }

    static func install(html: String, build: String) -> Bool {
        guard html.contains("APP_VER") else { return false }
        do {
            try FileManager.default.createDirectory(at: updateDir, withIntermediateDirectories: true)
            try html.write(to: updateDir.appendingPathComponent("index.html"), atomically: true, encoding: .utf8)
            try build.write(to: updateDir.appendingPathComponent("build.txt"), atomically: true, encoding: .utf8)
            try "0".write(to: trialFile, atomically: true, encoding: .utf8)
            return true
        } catch { return false }
    }
}

final class SchemeHandler: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.path == "/index.html" || url.path == "/" || url.path.isEmpty, let data = Store.page() else {
            task.didFailWithError(NSError(domain: NSURLErrorDomain, code: NSURLErrorFileDoesNotExist)); return
        }
        let res = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                  headerFields: ["Content-Type": "text/html; charset=utf-8", "Content-Length": String(data.count)])!
        task.didReceive(res); task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    var window: NSWindow!
    var web: WKWebView!

    func applicationDidFinishLaunching(_ note: Notification) {
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(SchemeHandler(), forURLScheme: "chanpara")
        cfg.websiteDataStore = .default()   // saved data stays on this Mac between launches
        cfg.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "chanpara")
        cfg.userContentController.addUserScript(WKUserScript(source: bridgeJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = false

        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        if #available(macOS 12.0, *) { web.underPageBackgroundColor = NSColor(red: 0.059, green: 0.067, blue: 0.075, alpha: 1) }
        if #available(macOS 13.3, *) { web.isInspectable = ProcessInfo.processInfo.environment["CHANPARA_DEV"] != nil }

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1360, height: 860),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        window.title = "Chanpara"
        window.backgroundColor = NSColor(red: 0.059, green: 0.067, blue: 0.075, alpha: 1)   // never flashes white while loading
        window.minSize = NSSize(width: 380, height: 560)
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("ChanparaMain")   // reopens where it was left
        window.makeKeyAndOrderFront(nil)

        buildMenu()
        web.load(URLRequest(url: startURL))
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    /* ---------- the menu bar: Quit, copy and paste in text boxes, zoom ---------- */
    func buildMenu() {
        let main = NSMenu()
        func item(_ title: String, _ action: Selector?, _ key: String, _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem {
            let i = NSMenuItem(title: title, action: action, keyEquivalent: key); i.keyEquivalentModifierMask = mods; return i
        }
        func menu(_ title: String, _ items: [NSMenuItem]) {
            let m = NSMenu(title: title); items.forEach(m.addItem)
            let top = NSMenuItem(); top.submenu = m; main.addItem(top)
        }
        menu("Chanpara", [item("About Chanpara", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), .separator(),
                          item("Hide Chanpara", #selector(NSApplication.hide(_:)), "h"), .separator(),
                          item("Quit Chanpara", #selector(NSApplication.terminate(_:)), "q")])
        menu("Edit", [item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "z", [.command, .shift]), .separator(),
                      item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"),
                      item("Paste", #selector(NSText.paste(_:)), "v"), item("Select All", #selector(NSText.selectAll(_:)), "a")])
        menu("View", [item("Bigger", #selector(zoomIn), "+"), item("Smaller", #selector(zoomOut), "-"), item("Actual Size", #selector(zoomReset), "0"), .separator(),
                      item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        menu("Window", [item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Zoom", #selector(NSWindow.performZoom(_:)), "")])
        NSApp.mainMenu = main
    }
    @objc func zoomIn() { web.pageZoom = min(web.pageZoom + 0.1, 2.0) }
    @objc func zoomOut() { web.pageZoom = max(web.pageZoom - 0.1, 0.6) }
    @objc func zoomReset() { web.pageZoom = 1.0 }

    /* ---------- what the page asks for ---------- */
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else { replyHandler(nil, nil); return }
        let args = body["args"] as? [Any] ?? []
        func s(_ i: Int) -> String { i < args.count ? (args[i] as? String ?? "\(args[i])") : "" }
        switch cmd {
        case "saveFile": replyHandler(saveFile(name: s(0), base64: s(2)), nil)
        case "openUrl": if let u = URL(string: s(0)) { NSWorkspace.shared.open(u) }; replyHandler(nil, nil)
        case "copy": NSPasteboard.general.clearContents(); NSPasteboard.general.setString(s(0), forType: .string); replyHandler(nil, nil)
        case "print":
            let info = NSPrintInfo.shared; info.paperSize = NSSize(width: 595, height: 842)   // A4
            let op = web.printOperation(with: info); op.view?.frame = web.bounds
            op.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil); replyHandler(nil, nil)
        case "appBuild": replyHandler(Store.bundledBuild, nil)
        case "installUpdate":
            let ok = Store.install(html: s(0), build: s(1)); replyHandler(ok, nil)
            if ok { DispatchQueue.main.async { self.web.load(URLRequest(url: startURL)) } }   // restart on the new version
        case "updateOk":   // the page opened fine: keep this version; tell it if an earlier one had to be put aside
            if FileManager.default.fileExists(atPath: Store.trialFile.path) { try? "ok".write(to: Store.trialFile, atomically: true, encoding: .utf8) }
            let rolled = Int(Store.text(Store.rolledFile)) ?? 0
            try? FileManager.default.removeItem(at: Store.rolledFile); replyHandler(rolled, nil)
        default: replyHandler(nil, nil)
        }
    }

    func saveFile(name: String, base64: String) -> Bool {
        var clean = name.components(separatedBy: CharacterSet(charactersIn: "/\\:*?\"<>|").union(.controlCharacters)).joined(separator: "_")
        if clean.isEmpty || clean == "." || clean == ".." { clean = "file" }
        guard let data = Data(base64Encoded: base64, options: .ignoreUnknownCharacters) else { return false }
        let dir = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0].appendingPathComponent("Chanpara", isDirectory: true)
        do { try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true); try data.write(to: dir.appendingPathComponent(clean), options: .atomic); return true }
        catch { return false }
    }

    /* links to websites, WhatsApp, phone numbers and email open outside the app */
    func webView(_ w: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, let scheme = url.scheme?.lowercased() else { decisionHandler(.cancel); return }
        if ["chanpara", "blob", "data", "about"].contains(scheme) { decisionHandler(.allow); return }
        NSWorkspace.shared.open(url); decisionHandler(.cancel)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url, url.scheme != "chanpara" { NSWorkspace.shared.open(url) }
        return nil
    }

    /* photos for items, staff and scanned memos */
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = p.allowsMultipleSelection
        panel.canChooseDirectories = false
        panel.beginSheetModal(for: window) { r in completionHandler(r == .OK ? panel.urls : nil) }
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert(); a.messageText = m; a.beginSheetModal(for: window) { _ in completionHandler() }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert(); a.messageText = m; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancel")
        a.beginSheetModal(for: window) { r in completionHandler(r == .alertFirstButtonReturn) }
    }
    // if the page's process ever stops (low memory), load it again instead of showing a blank window
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.load(URLRequest(url: startURL)) }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.activate(ignoringOtherApps: true)
app.run()
