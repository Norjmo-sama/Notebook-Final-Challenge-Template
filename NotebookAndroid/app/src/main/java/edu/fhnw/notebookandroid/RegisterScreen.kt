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
import com.google.firebase.auth.FirebaseAuthInvalidCredentialsException
import com.google.firebase.auth.FirebaseAuthUserCollisionException
import com.google.firebase.auth.FirebaseAuthWeakPasswordException

@Composable
fun RegisterScreen(onBackToLogin: () -> Unit) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var loading by remember { mutableStateOf(false) }

    AuthLayout(subtitle = "Create an account to get started.") {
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
            FieldDivider()
            CardTextField(
                value = confirmPassword,
                onValueChange = { confirmPassword = it },
                placeholder = "Confirm password",
                keyboardType = KeyboardType.Password,
                isPassword = true,
                showPassword = showPassword
            )
        }

        error?.let { ErrorText(it) }

        Spacer(Modifier.height(16.dp))

        PrimaryButton(
            text = if (loading) "Creating account…" else "Create account",
            enabled = !loading
        ) {
            // Validate before calling Firebase
            val trimmedEmail = email.trim()
            error = when {
                trimmedEmail.isEmpty() -> "Please enter your email address."
                password.length < 6 -> "Password must be at least 6 characters."
                password != confirmPassword -> "Passwords don't match."
                else -> null
            }
            if (error != null) return@PrimaryButton

            loading = true
            FirebaseAuth.getInstance()
                .createUserWithEmailAndPassword(trimmedEmail, password) // also signs the user in
                .addOnCompleteListener { task ->
                    loading = false
                    if (!task.isSuccessful) {
                        error = when (task.exception) {
                            is FirebaseAuthUserCollisionException -> "An account with this email already exists."
                            is FirebaseAuthWeakPasswordException -> "Password must be at least 6 characters."
                            is FirebaseAuthInvalidCredentialsException -> "Please enter a valid email address."
                            else -> "Couldn't create account. Please try again."
                        }
                    }
                }
        }

        Spacer(Modifier.height(8.dp))

        TextButton(onClick = onBackToLogin) {
            Text("Already have an account? Log in", color = BrandBlue)
        }
    }
}
