package edu.fhnw.notebookandroid

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URI
private const val API_URL = "http://10.0.2.2:3001/authed"

@Composable
fun HomeScreen(email: String?) {
    var result by remember { mutableStateOf<String?>(null) }
    var checking by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    val tonalColors = ButtonDefaults.filledTonalButtonColors(
        containerColor = Color(0xFFEDEDF2),
        contentColor = BrandBlue
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.White)
            .systemBarsPadding()
            .padding(20.dp)
    ) {
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentAlignment = Alignment.Center
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("You're logged in.", fontSize = 18.sp, color = TextPrimary)
                if (email != null) {
                    Spacer(Modifier.height(4.dp))
                    Text(email, fontSize = 14.sp, color = TextSecondary)
                }
            }
        }

        result?.let {
            Text(
                text = it,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
                textAlign = TextAlign.Center,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp)
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            FilledTonalButton(
                onClick = {
                    val user = FirebaseAuth.getInstance().currentUser ?: return@FilledTonalButton
                    checking = true
                    result = null
                    // 1. Get the Firebase ID token, 2. send it to the API
                    user.getIdToken(false).addOnCompleteListener { task ->
                        if (!task.isSuccessful) {
                            result = "Couldn't get token"
                            checking = false
                            return@addOnCompleteListener
                        }
                        val token = task.result.token ?: ""
                        scope.launch {
                            result = withContext(Dispatchers.IO) { callAuthed(token) }
                            checking = false
                        }
                    }
                },
                enabled = !checking,
                colors = tonalColors,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text(if (checking) "Checking…" else "Check API")
            }

            FilledTonalButton(
                onClick = { FirebaseAuth.getInstance().signOut() },
                colors = tonalColors,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
            ) {
                Text("Log out")
            }
        }
    }
}

private fun callAuthed(token: String): String {
    return try {
        val connection = URI(API_URL).toURL().openConnection() as HttpURLConnection
        connection.setRequestProperty("Authorization", "Bearer $token")
        connection.connectTimeout = 5000
        connection.readTimeout = 5000
        val code = connection.responseCode
        val stream = if (code in 200..299) connection.inputStream else connection.errorStream
        val body = stream?.bufferedReader()?.use { it.readText() } ?: ""
        connection.disconnect()
        "$code: $body"
    } catch (e: Exception) {
        "Error: ${e.message}"
    }
}
