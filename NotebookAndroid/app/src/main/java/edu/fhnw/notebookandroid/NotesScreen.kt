package edu.fhnw.notebookandroid

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.launch

/** The main screen: the user's notes in a grid, + to create, Log out. */
@Composable
fun NotesScreen(onNewNote: () -> Unit, onOpenNote: (Note) -> Unit) {
    var notes by remember { mutableStateOf<List<Note>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    val scope = rememberCoroutineScope()

    suspend fun loadNotes() {
        loading = true
        try {
            notes = NotesApi.listNotes()
            error = null
        } catch (e: Exception) {
            error = e.message ?: "Couldn't load notes."
        } finally {
            loading = false
        }
    }

    // Runs each time this screen appears, including when coming back from the editor
    LaunchedEffect(Unit) { loadNotes() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ScreenBackground)
            .systemBarsPadding()
    ) {
        // Top bar: Log out on the left, + on the right
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            // MainActivity's AuthStateListener switches back to the login screen
            TextButton(onClick = { FirebaseAuth.getInstance().signOut() }) {
                Text("Log out", color = BrandBlue, fontSize = 16.sp)
            }
            IconButton(onClick = onNewNote) {
                Icon(painterResource(R.drawable.ic_add), contentDescription = "New note", tint = BrandBlue)
            }
        }

        Text(
            text = "Notes",
            fontSize = 34.sp,
            fontWeight = FontWeight.Bold,
            color = TextPrimary,
            modifier = Modifier.padding(horizontal = 20.dp, vertical = 4.dp)
        )

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
        ) {
            val currentError = error
            when {
                loading && notes.isEmpty() ->
                    CircularProgressIndicator(Modifier.align(Alignment.Center), color = BrandBlue)

                currentError != null && notes.isEmpty() ->
                    MessageState(
                        title = "Couldn't load notes",
                        message = currentError,
                        buttonText = "Try again",
                        onButtonClick = { scope.launch { loadNotes() } }
                    )

                notes.isEmpty() ->
                    MessageState(
                        title = "No notes yet",
                        message = "Create your first note to get started.",
                        buttonText = "New note",
                        onButtonClick = onNewNote
                    )

                else ->
                    // As many columns as fit: 2 on phones, more on tablets / landscape
                    LazyVerticalGrid(
                        columns = GridCells.Adaptive(minSize = 160.dp),
                        contentPadding = PaddingValues(16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        items(notes, key = { it.id }) { note ->
                            NoteCard(note = note, onClick = { onOpenNote(note) })
                        }
                    }
            }
        }
    }
}

/** Centered title, message and button, used for the empty and error states. */
@Composable
private fun MessageState(title: String, message: String, buttonText: String, onButtonClick: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(40.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(title, fontSize = 18.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary)
        Spacer(Modifier.height(6.dp))
        Text(message, fontSize = 14.sp, color = TextSecondary, textAlign = TextAlign.Center)
        Spacer(Modifier.height(20.dp))
        PrimaryButton(text = buttonText, enabled = true, onClick = onButtonClick)
    }
}
