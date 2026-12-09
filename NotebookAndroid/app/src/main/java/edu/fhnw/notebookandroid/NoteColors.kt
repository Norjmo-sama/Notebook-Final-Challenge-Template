package edu.fhnw.notebookandroid

import androidx.annotation.ColorRes
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.colorResource

data class NoteColorOption(val id: String, val label: String, @ColorRes val colorRes: Int)

object NoteColors {
    val all = listOf(
        NoteColorOption("yellow", "Yellow", R.color.yellow_1),
        NoteColorOption("blue", "Blue", R.color.blue_1),
        NoteColorOption("green", "Green", R.color.green_1),
        NoteColorOption("pink", "Pink", R.color.pink_1),
        NoteColorOption("gray", "Gray", R.color.gray_1)
    )

    const val DEFAULT = "yellow"

    @ColorRes
    fun colorResFor(id: String?): Int = (all.firstOrNull { it.id == id } ?: all.first()).colorRes

    @Composable
    fun colorFor(id: String?): Color = colorResource(colorResFor(id))
}
