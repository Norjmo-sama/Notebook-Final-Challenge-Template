package edu.fhnw.notebookandroid

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

/** Create a new note (note == null) or edit an existing one. */
@Composable
fun NoteEditorScreen(note: Note?, onClose: () -> Unit) {
    var title by remember { mutableStateOf(note?.title ?: "") }
    var content by remember { mutableStateOf(note?.content ?: "") }
    var saving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var showDeleteDialog by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val busy = saving || deleting

    // The phone's back gesture closes the editor
    BackHandler(enabled = !busy, onBack = onClose)

    fun save() {
        val trimmedTitle = title.trim()
        if (trimmedTitle.isEmpty()) {
            error = "Title is required."
            return
        }
        error = null
        saving = true
        scope.launch {
            try {
                if (note != null) NotesApi.updateNote(note.id, trimmedTitle, content)
                else NotesApi.createNote(trimmedTitle, content)
                onClose() // back to the grid, which reloads
            } catch (e: Exception) {
                error = e.message ?: "Couldn't save the note."
            } finally {
                saving = false
            }
        }
    }

    fun delete() {
        if (note == null) return
        deleting = true
        scope.launch {
            try {
                NotesApi.deleteNote(note.id)
                onClose()
            } catch (e: Exception) {
                error = e.message ?: "Couldn't delete the note."
            } finally {
                deleting = false
            }
        }
    }

    // Plain fields without boxes or underlines
    val plainColors = TextFieldDefaults.colors(
        focusedContainerColor = Color.Transparent,
        unfocusedContainerColor = Color.Transparent,
        focusedIndicatorColor = Color.Transparent,
        unfocusedIndicatorColor = Color.Transparent,
        cursorColor = BrandBlue
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.White)
            .systemBarsPadding()
            .imePadding()
    ) {
        // Top bar: back on the left, delete + Save on the right
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onClose, enabled = !busy) {
                Icon(painterResource(R.drawable.ic_arrow_back), contentDescription = "Back", tint = TextPrimary)
            }
            Spacer(Modifier.weight(1f))
            if (note != null) {
                IconButton(onClick = { showDeleteDialog = true }, enabled = !busy) {
                    Icon(painterResource(R.drawable.ic_delete), contentDescription = "Delete note", tint = ErrorRed)
                }
            }
            TextButton(onClick = { save() }, enabled = !busy) {
                Text(
                    text = if (saving) "Saving…" else "Save",
                    color = BrandBlue,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        error?.let {
            Text(it, color = ErrorRed, fontSize = 13.sp, modifier = Modifier.padding(horizontal = 20.dp))
        }

        TextField(
            value = title,
            onValueChange = { title = it },
            placeholder = { Text("Title", fontSize = 28.sp, fontWeight = FontWeight.Bold) },
            textStyle = TextStyle(fontSize = 28.sp, fontWeight = FontWeight.Bold, color = TextPrimary),
            colors = plainColors,
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 4.dp)
        )

        TextField(
            value = content,
            onValueChange = { content = it },
            placeholder = { Text("Start writing…", fontSize = 16.sp) },
            textStyle = TextStyle(fontSize = 16.sp, lineHeight = 24.sp, color = TextPrimary),
            colors = plainColors,
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .padding(horizontal = 4.dp)
        )
    }

    // Deleting requires confirmation (3.4)
    if (showDeleteDialog) {
        AlertDialog(
            onDismissRequest = { showDeleteDialog = false },
            title = { Text("Delete this note?") },
            text = { Text("This can't be undone.") },
            confirmButton = {
                TextButton(onClick = {
                    showDeleteDialog = false
                    delete()
                }) { Text("Delete", color = ErrorRed) }
            },
            dismissButton = {
                TextButton(onClick = { showDeleteDialog = false }) { Text("Cancel", color = BrandBlue) }
            }
        )
    }
}
