package com.aocalux.blattkomma;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.util.Base64;
import java.util.Objects;

import javafx.application.Application;
import javafx.application.Platform;
import javafx.concurrent.Worker;
import javafx.scene.Scene;
import javafx.scene.control.Alert;
import javafx.scene.web.WebEngine;
import javafx.scene.web.WebView;
import javafx.stage.FileChooser;
import javafx.stage.Stage;

public class App extends Application {

    public static final String APP_URL = Objects.requireNonNull(
            App.class.getResource("/index.html"),
            "index.html fehlt unter src/main/resources").toExternalForm();

    private static final URI EDITOR_URI = URI.create(APP_URL);
    private static final String SAVE_PREFIX = "blattkomma:save:";

    @Override
    public void start(Stage window) {
        WebView view = new WebView();
        WebEngine engine = view.getEngine();

        engine.setCreatePopupHandler(features -> openPopup());

        engine.setOnAlert(event -> {
            String message = event.getData();
            Platform.runLater(() -> showAlert(window, Alert.AlertType.WARNING, null, message));
        });

        engine.setPromptHandler(prompt -> {
            String message = prompt.getMessage();

            if (!isEditorPage(engine)
                    || message == null
                    || !message.startsWith(SAVE_PREFIX)) {
                return null;
            }

            String filename = prompt.getDefaultValue();
            String base64 = message.substring(SAVE_PREFIX.length());

            Platform.runLater(() -> saveFile(window, filename, base64));
            return "";
        });

        engine.getLoadWorker().stateProperty().addListener((observable, oldState, state) -> {
            if (state == Worker.State.SUCCEEDED && isEditorPage(engine)) {
                installSaveHandler(engine);
            }
        });

        window.setTitle("Blattkomma");
        window.setScene(new Scene(view, 1200, 800));
        window.show();

        engine.load(APP_URL);
    }

    private boolean isEditorPage(WebEngine engine) {
        String location = engine.getLocation();
        if (location == null || location.isBlank()) {
            return false;
        }

        try {
            return EDITOR_URI.equals(URI.create(location));
        } catch (IllegalArgumentException error) {
            return false;
        }
    }

    private void installSaveHandler(WebEngine engine) {
        engine.executeScript("""
                window.download = function (blob, filename) {
                    const reader = new FileReader();

                    reader.onload = () => {
                        const dataUrl = reader.result;
                        const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
                        window.prompt("%s" + base64, filename);
                    };

                    reader.onerror = () => {
                        alert("Die Datei konnte nicht zum Speichern vorbereitet werden.");
                    };

                    reader.readAsDataURL(blob);
                };
                """.formatted(SAVE_PREFIX));
    }

    private void saveFile(Stage owner, String filename, String base64) {
        FileChooser chooser = new FileChooser();
        chooser.setTitle("Datei speichern");

        if (filename != null && !filename.isBlank()) {
            chooser.setInitialFileName(filename.replace('/', '_').replace('\\', '_'));
        }

        var file = chooser.showSaveDialog(owner);
        if (file == null) {
            return;
        }

        try {
            byte[] contents = Base64.getDecoder().decode(base64);
            Files.write(file.toPath(), contents);
        } catch (IOException | IllegalArgumentException error) {
            showAlert(
                    owner,
                    Alert.AlertType.ERROR,
                    "Datei konnte nicht gespeichert werden",
                    error.getMessage());
        }
    }

    private void showAlert(Stage owner, Alert.AlertType type, String heading, String message) {
        Alert alert = new Alert(type);
        alert.initOwner(owner);
        alert.setHeaderText(heading);
        alert.setContentText(message);
        alert.showAndWait();
    }

    private WebEngine openPopup() {
        WebView previewView = new WebView();
        WebEngine previewEngine = previewView.getEngine();

        Stage previewWindow = new Stage();
        previewWindow.setTitle("Blattkomma – Live-Vorschau");
        previewWindow.setScene(new Scene(previewView, 1000, 800));

        previewEngine.setOnVisibilityChanged(event -> {
            if (!event.getData()) {
                previewWindow.close();
            }
        });

        previewEngine.locationProperty().addListener((observable, oldLocation, location) -> {
            if (location == null
                    || !(location.startsWith("https://") || location.startsWith("http://"))) {
                return;
            }

            Platform.runLater(() -> {
                previewEngine.getLoadWorker().cancel();
                previewWindow.close();
                getHostServices().showDocument(location);
            });
        });

        previewWindow.show();
        return previewEngine;
    }

    public static void main(String[] args) {
        launch(args);
    }
}