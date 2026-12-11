//
//  BlattkommaApp.swift
//  Blattkomma
//
//  Created by Julia Prickartz on 11.12.26.
//

import SwiftUI

@main
struct BlattkommaApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .toolbar(removing: .title)
        }
        .commands {
            BlattkommaFileCommands()
        }
    }
}

private struct BlattkommaFileCommands: Commands {
    @FocusedValue(\.blattkommaMenuTarget) private var menuTarget

    var body: some Commands {
        CommandGroup(after: .newItem) {
            Button("Datei öffnen …") {
                menuTarget?.perform(.open)
            }
            .keyboardShortcut("o", modifiers: .command)
            .disabled(menuTarget == nil)
        }

        CommandGroup(replacing: .saveItem) {
            Button("Datei speichern …") {
                menuTarget?.perform(.save)
            }
            .keyboardShortcut("s", modifiers: .command)
            .disabled(menuTarget == nil)

            Divider()

            Button("Vorlage öffnen …") {
                menuTarget?.perform(.openTemplate)
            }
            .disabled(menuTarget == nil)

            Button("Vorlage speichern …") {
                menuTarget?.perform(.saveTemplate)
            }
            .disabled(menuTarget == nil)

            Divider()

            Button("PDF zur Weitergabe exportieren …") {
                menuTarget?.perform(.exportPDF)
            }
            .keyboardShortcut("e", modifiers: [.command, .shift])
            .disabled(menuTarget == nil)
        }
        
        CommandGroup(replacing: .appInfo) {
            Button("Über Blattkomma") {
                menuTarget?.perform(.about)
            }
            .disabled(menuTarget == nil)
        }
    }
}
