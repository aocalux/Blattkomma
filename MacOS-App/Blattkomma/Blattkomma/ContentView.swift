//
//  ContentView.swift
//  Blattkomma
//
//  Created by Julia Prickartz on 11.12.26.
//

import AppKit
import SwiftUI
import WebKit

struct ContentView: View {
    @State private var menuTarget = BlattkommaMenuTarget()

    private let startPage = Bundle.main.url(
        forResource: "index",
        withExtension: "html",
        subdirectory: "Web"
    )

    var body: some View {
        Group {
            if let startPage {
                BlattkommaWebView(htmlURL: startPage, menuTarget: menuTarget)
                    .focusedSceneValue(\.blattkommaMenuTarget, menuTarget)
            } else {
                Text("Web/index.html fehlt im App-Bundle.")
                    .padding()
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .frame(minWidth: 1350, minHeight: 800)
    }
}

// The native File menu uses the same actions as the web editor.
enum BlattkommaAction: String {
    case open = "open"
    case save = "saveMarkdown"
    case openTemplate = "openTemplate"
    case saveTemplate = "saveTemplate"
    case exportPDF = "saveClean"
    case about = "openAbout"
}

@MainActor
final class BlattkommaMenuTarget {
    weak var webView: WKWebView?

    func perform(_ action: BlattkommaAction) {
        webView?.evaluateJavaScript(
            "document.getElementById('\(action.rawValue)')?.click();"
        )
    }
}

private struct BlattkommaMenuTargetKey: FocusedValueKey {
    typealias Value = BlattkommaMenuTarget
}

extension FocusedValues {
    var blattkommaMenuTarget: BlattkommaMenuTarget? {
        get { self[BlattkommaMenuTargetKey.self] }
        set { self[BlattkommaMenuTargetKey.self] = newValue }
    }
}

private struct BlattkommaWebView: NSViewRepresentable {
    let htmlURL: URL
    let menuTarget: BlattkommaMenuTarget

    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    func makeNSView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        let hideTemplateLink = WKUserScript(
            source: """
                document.getElementById("shareLayout")
                    ?.style.setProperty("display", "none", "important");
                """,
            injectionTime: .atDocumentEnd,
            forMainFrameOnly: true
        )
        configuration.userContentController.addUserScript(hideTemplateLink)

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.uiDelegate = context.coordinator
        webView.navigationDelegate = context.coordinator
        menuTarget.webView = webView

        webView.loadFileURL(
            htmlURL,
            allowingReadAccessTo: htmlURL.deletingLastPathComponent()
        )
        return webView
    }

    func updateNSView(_ webView: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKUIDelegate, WKNavigationDelegate,
        WKDownloadDelegate, NSWindowDelegate, NSToolbarDelegate
    {
        private struct PendingDownload {
            let temporaryURL: URL
            let suggestedFilename: String
        }

        private let previewTitle = "Blattkomma: Live-Vorschau"
        private let previewTitleID = NSToolbarItem.Identifier("PreviewTitle")

        private var previewWindow: NSWindow?
        private var pendingDownloads: [ObjectIdentifier: PendingDownload] = [:]

        // MARK: - Live preview

        func webView(
            _ webView: WKWebView,
            createWebViewWith configuration: WKWebViewConfiguration,
            for navigationAction: WKNavigationAction,
            windowFeatures: WKWindowFeatures
        ) -> WKWebView? {
            guard navigationAction.targetFrame == nil else { return nil }

            // The editor opens a blank popup and writes the preview into it.
            if let url = navigationAction.request.url,
               url.absoluteString != "about:blank",
               !url.absoluteString.isEmpty {
                if url.scheme == "https" || url.scheme == "http" {
                    NSWorkspace.shared.open(url)
                }
                return nil
            }

            let preview = WKWebView(frame: .zero, configuration: configuration)
            preview.uiDelegate = self
            preview.navigationDelegate = self

            let window = NSWindow(
                contentRect: NSRect(x: 0, y: 0, width: 940, height: 900),
                styleMask: [.titled, .closable, .miniaturizable, .resizable],
                backing: .buffered,
                defer: false
            )
            window.title = previewTitle
            window.titleVisibility = .hidden
            window.isReleasedWhenClosed = false
            window.delegate = self
            window.contentView = preview

            let toolbar = NSToolbar(
                identifier: NSToolbar.Identifier("PreviewToolbar")
            )
            toolbar.centeredItemIdentifiers = [previewTitleID]
            toolbar.delegate = self
            window.toolbar = toolbar
            window.toolbarStyle = .unifiedCompact

            previewWindow?.close()
            previewWindow = window
            window.center()
            window.makeKeyAndOrderFront(nil)

            return preview
        }

        func webViewDidClose(_ webView: WKWebView) {
            guard previewWindow?.contentView === webView else { return }
            previewWindow?.close()
        }

        func windowWillClose(_ notification: Notification) {
            guard let window = notification.object as? NSWindow,
                  window === previewWindow else { return }
            previewWindow = nil
        }

        func toolbarAllowedItemIdentifiers(
            _ toolbar: NSToolbar
        ) -> [NSToolbarItem.Identifier] {
            [previewTitleID]
        }

        func toolbarDefaultItemIdentifiers(
            _ toolbar: NSToolbar
        ) -> [NSToolbarItem.Identifier] {
            [previewTitleID]
        }

        func toolbar(
            _ toolbar: NSToolbar,
            itemForItemIdentifier itemIdentifier: NSToolbarItem.Identifier,
            willBeInsertedIntoToolbar flag: Bool
        ) -> NSToolbarItem? {
            guard itemIdentifier == previewTitleID else { return nil }

            let title = NSTextField(labelWithString: previewTitle)
            title.font = .systemFont(ofSize: NSFont.systemFontSize, weight: .semibold)
            title.sizeToFit()

            let item = NSToolbarItem(itemIdentifier: itemIdentifier)
            item.label = previewTitle
            item.view = title
            return item
        }

        // MARK: - Open files

        func webView(
            _ webView: WKWebView,
            runOpenPanelWith parameters: WKOpenPanelParameters,
            initiatedByFrame frame: WKFrameInfo
        ) async -> [URL]? {
            let panel = NSOpenPanel()
            panel.canChooseFiles = true
            panel.canChooseDirectories = parameters.allowsDirectories
            panel.allowsMultipleSelection = parameters.allowsMultipleSelection

            return panel.runModal() == .OK ? panel.urls : nil
        }

        // MARK: - Save Markdown and PDF

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction
        ) async -> WKNavigationActionPolicy {
            navigationAction.shouldPerformDownload ? .download : .allow
        }

        func webView(
            _ webView: WKWebView,
            navigationAction: WKNavigationAction,
            didBecome download: WKDownload
        ) {
            download.delegate = self
        }

        func download(
            _ download: WKDownload,
            decideDestinationUsing response: URLResponse,
            suggestedFilename: String
        ) async -> URL? {
            let temporaryURL = FileManager.default.temporaryDirectory
                .appendingPathComponent(UUID().uuidString)

            pendingDownloads[ObjectIdentifier(download)] = PendingDownload(
                temporaryURL: temporaryURL,
                suggestedFilename: suggestedFilename
            )
            return temporaryURL
        }

        func downloadDidFinish(_ download: WKDownload) {
            guard let pending = pendingDownloads.removeValue(
                forKey: ObjectIdentifier(download)
            ) else { return }

            defer {
                try? FileManager.default.removeItem(at: pending.temporaryURL)
            }

            let panel = NSSavePanel()
            panel.nameFieldStringValue = pending.suggestedFilename

            guard panel.runModal() == .OK, let destination = panel.url else {
                return
            }

            do {
                let data = try Data(contentsOf: pending.temporaryURL)
                try data.write(to: destination, options: .atomic)
            } catch {
                NSAlert(error: error).runModal()
            }
        }

        func download(
            _ download: WKDownload,
            didFailWithError error: any Error,
            resumeData: Data?
        ) {
            if let pending = pendingDownloads.removeValue(
                forKey: ObjectIdentifier(download)
            ) {
                try? FileManager.default.removeItem(at: pending.temporaryURL)
            }

            NSAlert(error: error).runModal()
        }
    }
}
