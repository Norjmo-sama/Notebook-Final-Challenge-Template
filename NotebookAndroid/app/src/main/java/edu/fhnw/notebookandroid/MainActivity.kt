package edu.fhnw.notebookandroid

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.google.firebase.auth.FirebaseAuth
import edu.fhnw.notebookandroid.ui.theme.NotebookAndroidTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {

            NotebookAndroidTheme(dynamicColor = false) {
                PocketNotebookApp()
            }
        }
    }
}

@Composable
fun PocketNotebookApp() {
    val auth = remember { FirebaseAuth.getInstance() }

    var user by remember { mutableStateOf(auth.currentUser) }
    var showRegister by remember { mutableStateOf(false) }

    DisposableEffect(auth) {
        val listener = FirebaseAuth.AuthStateListener { firebaseAuth ->
            user = firebaseAuth.currentUser
            if (user != null) showRegister = false
        }
        auth.addAuthStateListener(listener)
        onDispose { auth.removeAuthStateListener(listener) }
    }

    val currentUser = user
    when {
        currentUser != null -> HomeScreen(email = currentUser.email)
        showRegister -> RegisterScreen(onBackToLogin = { showRegister = false })
        else -> LoginScreen(onCreateAccount = { showRegister = true })
    }
}
