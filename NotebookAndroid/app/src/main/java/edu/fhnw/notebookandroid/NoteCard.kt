package edu.fhnw.notebookandroid

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun NoteCard(
    note: Note,
    onClick: () -> Unit,
    onTogglePin: () -> Unit,
    modifier: Modifier = Modifier
) {
    val hasContent = note.content.isNotBlank()

    Box(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(NoteColors.colorFor(note.color))
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onClick)
        ) {
            note.photoId?.let { photoId ->
                RemoteImage(
                    url = NotesApi.photoUrl(photoId),
                    contentDescription = null,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(PHOTO_HEIGHT)
                )
            }
            Column(Modifier.padding(start = 16.dp, top = 16.dp, bottom = 16.dp, end = 40.dp)) {
            Text(
                text = note.title,
                fontSize = 16.sp,
                fontWeight = FontWeight.SemiBold,
                color = TextPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(Modifier.height(6.dp))
            Text(
                text = if (hasContent) note.content else "No content",
                fontSize = 14.sp,
                lineHeight = 20.sp,
                fontStyle = if (hasContent) FontStyle.Normal else FontStyle.Italic,
                color = if (hasContent) Color(0xFF3A3A3C) else Color(0xFF8E8E93),
                maxLines = 4,
                overflow = TextOverflow.Ellipsis
            )
            }
        }

        IconButton(
            onClick = onTogglePin,
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = if (note.photoId != null) PHOTO_HEIGHT + 4.dp else 4.dp, end = 4.dp)
                .size(40.dp)
        ) {
            Icon(
                painter = painterResource(if (note.pinned) R.drawable.ic_pin_solid else R.drawable.ic_pin_outline),
                contentDescription = if (note.pinned) "Unpin ${note.title}" else "Pin ${note.title}",
                tint = Color.Unspecified
            )
        }
    }
}

private val PHOTO_HEIGHT = 110.dp
