package edu.fhnw.notebookandroid

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.google.firebase.auth.FirebaseAuth

@Composable
fun LoginScreen(onCreateAccount: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(false) }

    AuthLayout(subtitle = "Log in to see your notes.") {
        FieldCard {
            CardTextField(
                value = email,
                onValueChange = { email = it },
                placeholder = "Email address",
                keyboardType = KeyboardType.Email
            )
            FieldDivider()
            CardTextField(
                value = password,
                onValueChange = { password = it },
                placeholder = "Password",
                keyboardType = KeyboardType.Password,
                isPassword = true,
                showPassword = showPassword,
                onTogglePassword = { showPassword = !showPassword }
            )
        }

        error?.let { ErrorText(it) }

        Spacer(Modifier.height(16.dp))

        PrimaryButton(text = if (loading) "Logging in…" else "Log in", enabled = !loading) {
            if (email.isBlank() || password.isBlank()) {
                error = "Please enter your email and password."
                return@PrimaryButton
            }
            error = null
            loading = true
            FirebaseAuth.getInstance()
                .signInWithEmailAndPassword(email.trim(), password)
                .addOnCompleteListener { task ->
                    loading = false
                    if (!task.isSuccessful) {
                        error = "Wrong email or password."
                    }
                }
        }

        Spacer(Modifier.height(8.dp))

        TextButton(onClick = onCreateAccount) {
            Text("Create account", color = BrandBlue)
        }
    }
}
