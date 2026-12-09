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
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyGridScope
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.launch

@Composable
fun NotesScreen(onNewNote: () -> Unit, onOpenNote: (Note) -> Unit) {
    var notes by remember { mutableStateOf<List<Note>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var pinError by remember { mutableStateOf<String?>(null) }
    var search by remember { mutableStateOf("") }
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

    fun togglePin(note: Note) {
        val before = notes
        pinError = null
        notes = notes.map { if (it.id == note.id) it.copy(pinned = !note.pinned) else it }
        scope.launch {
            try {
                val saved = NotesApi.setPinned(note.id, !note.pinned)
                notes = notes.map { if (it.id == saved.id) saved else it }
            } catch (e: Exception) {
                notes = before
                pinError = e.message ?: "Couldn't update the pin."
            }
        }
    }

    LaunchedEffect(Unit) { loadNotes() }

    val query = search.trim()
    val matches = if (query.isEmpty()) notes else notes.filter {
        it.title.contains(query, ignoreCase = true) || it.content.contains(query, ignoreCase = true)
    }
    val pinnedNotes = matches.filter { it.pinned }.sortedByDescending { it.updatedAt }
    val otherNotes = matches.filter { !it.pinned }.sortedByDescending { it.updatedAt }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(ScreenBackground)
            .systemBarsPadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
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

        TextField(
            value = search,
            onValueChange = { search = it },
            placeholder = { Text("Search notes") },
            singleLine = true,
            leadingIcon = {
                Icon(painterResource(R.drawable.ic_search), contentDescription = null, tint = TextSecondary)
            },
            trailingIcon = if (search.isNotEmpty()) {
                { TextButton(onClick = { search = "" }) { Text("Clear", color = BrandBlue) } }
            } else null,
            shape = RoundedCornerShape(12.dp),
            colors = TextFieldDefaults.colors(
                focusedContainerColor = Color(0xFFE5E5EA),
                unfocusedContainerColor = Color(0xFFE5E5EA),
                focusedIndicatorColor = Color.Transparent,
                unfocusedIndicatorColor = Color.Transparent,
                cursorColor = BrandBlue
            ),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 8.dp)
        )

        pinError?.let {
            Text(it, color = ErrorRed, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 20.dp))
        }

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

                matches.isEmpty() ->
                    MessageState(
                        title = "No matching notes",
                        message = "Nothing matches \"$query\".",
                        buttonText = "Clear search",
                        onButtonClick = { search = "" }
                    )

                else ->
                    LazyVerticalGrid(
                        columns = GridCells.Adaptive(minSize = 160.dp),
                        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        if (query.isNotEmpty()) {
                            fullWidth {
                                val count = matches.size
                                Text("$count matching ${if (count == 1) "note" else "notes"}", color = TextSecondary, fontSize = 14.sp)
                            }
                        }

                        if (pinnedNotes.isNotEmpty()) {
                            fullWidth { SectionHeader("PINNED") }
                            items(pinnedNotes, key = { it.id }) { note ->
                                NoteCard(note = note, onClick = { onOpenNote(note) }, onTogglePin = { togglePin(note) })
                            }
                        }

                        if (otherNotes.isNotEmpty()) {
                            fullWidth { SectionHeader("NOTES") }
                            items(otherNotes, key = { it.id }) { note ->
                                NoteCard(note = note, onClick = { onOpenNote(note) }, onTogglePin = { togglePin(note) })
                            }
                        }
                    }
            }
        }
    }
}

private fun LazyGridScope.fullWidth(content: @Composable () -> Unit) {
    item(span = { GridItemSpan(maxLineSpan) }) { content() }
}

@Composable
private fun SectionHeader(title: String) {
    Text(
        text = title,
        fontSize = 12.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 1.sp,
        color = TextSecondary,
        modifier = Modifier.padding(top = 8.dp)
    )
}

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
