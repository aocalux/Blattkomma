package com.aocalux.blattkomma;

import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.web.WebView;
import javafx.stage.Stage;

public class App extends Application {
    
    public static final String APP_URL = "https://app.made4edu.com/blattkomma/";

    @Override
    public void start(Stage window) {
        WebView view = new WebView();

        window.setTitle("Blattkomma");
        window.setScene(new Scene(view, 1200, 800));
        window.show();

        view.getEngine().load(APP_URL);
    }

    public static void main(String[] args) {
        launch(args);
    }
}
