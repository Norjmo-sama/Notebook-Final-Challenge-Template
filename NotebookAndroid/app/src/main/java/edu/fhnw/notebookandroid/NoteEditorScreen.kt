package edu.fhnw.notebookandroid

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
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
import androidx.compose.ui.res.colorResource
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

@Composable
fun NoteEditorScreen(note: Note?, onClose: () -> Unit) {
    var title by remember { mutableStateOf(note?.title ?: "") }
    var content by remember { mutableStateOf(note?.content ?: "") }
    var color by remember { mutableStateOf(note?.color ?: NoteColors.DEFAULT) }
    var pinned by remember { mutableStateOf(note?.pinned ?: false) }
    var saving by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var showDeleteDialog by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val busy = saving || deleting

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
                if (note != null) NotesApi.updateNote(note.id, trimmedTitle, content, color, pinned)
                else NotesApi.createNote(trimmedTitle, content, color, pinned)
                onClose()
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
            .background(NoteColors.colorFor(color))
            .systemBarsPadding()
            .imePadding()
    ) {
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

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                NoteColors.all.forEach { option ->
                    ColorSwatch(
                        option = option,
                        selected = option.id == color,
                        onSelect = { color = option.id }
                    )
                }
            }
            Spacer(Modifier.weight(1f))
            Text("Pinned", fontSize = 14.sp, color = TextPrimary, modifier = Modifier.padding(end = 8.dp))
            Switch(
                checked = pinned,
                onCheckedChange = { pinned = it },
                colors = SwitchDefaults.colors(checkedTrackColor = BrandBlue),
                modifier = Modifier.semantics { contentDescription = "Pinned" }
            )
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

@Composable
private fun ColorSwatch(option: NoteColorOption, selected: Boolean, onSelect: () -> Unit) {
    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .size(30.dp)
            .clip(CircleShape)
            .background(colorResource(option.colorRes))
            .border(
                width = if (selected) 2.5.dp else 1.dp,
                color = if (selected) TextPrimary else Color.Black.copy(alpha = 0.15f),
                shape = CircleShape
            )
            .selectable(selected = selected, role = Role.RadioButton, onClick = onSelect)
            .semantics { contentDescription = option.label }
    ) {
        if (selected) Text("✓", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
    }
}
