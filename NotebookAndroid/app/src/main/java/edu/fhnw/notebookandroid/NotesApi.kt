package edu.fhnw.notebookandroid

import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URI
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

data class Note(
    val id: String,
    val title: String,
    val content: String,
    val color: String,
    val pinned: Boolean,
    val createdAt: String,
    val updatedAt: String
)

class ApiException(message: String) : Exception(message)

object NotesApi {
    private const val BASE_URL = "http://10.0.2.2:3001"

    suspend fun listNotes(): List<Note> {
        val array = JSONArray(send("/notes", "GET"))
        return (0 until array.length()).map { array.getJSONObject(it).toNote() }
    }

    suspend fun createNote(title: String, content: String, color: String, pinned: Boolean): Note =
        JSONObject(send("/notes", "POST", noteJson(title, content, color, pinned))).toNote()

    suspend fun updateNote(id: String, title: String, content: String, color: String, pinned: Boolean): Note =
        JSONObject(send("/notes/$id", "PATCH", noteJson(title, content, color, pinned))).toNote()

    suspend fun setPinned(id: String, pinned: Boolean): Note =
        JSONObject(send("/notes/$id", "PATCH", JSONObject().put("pinned", pinned))).toNote()

    suspend fun deleteNote(id: String) {
        send("/notes/$id", "DELETE")
    }

    private fun noteJson(title: String, content: String, color: String, pinned: Boolean) =
        JSONObject()
            .put("title", title)
            .put("content", content)
            .put("color", color)
            .put("pinned", pinned)

    private fun JSONObject.toNote() = Note(
        id = getString("_id"),
        title = optString("title"),
        content = optString("content"),
        color = optString("color", NoteColors.DEFAULT),
        pinned = optBoolean("pinned", false),
        createdAt = optString("createdAt"),
        updatedAt = optString("updatedAt")
    )

    private suspend fun idToken(): String {
        val user = FirebaseAuth.getInstance().currentUser ?: throw ApiException("You're not logged in.")
        return suspendCancellableCoroutine { continuation ->
            user.getIdToken(false)
                .addOnSuccessListener { result ->
                    val token = result.token
                    if (token != null) continuation.resume(token)
                    else continuation.resumeWithException(ApiException("Couldn't get token."))
                }
                .addOnFailureListener { continuation.resumeWithException(it) }
        }
    }

    private suspend fun send(path: String, method: String, body: JSONObject? = null): String {
        val token = idToken()
        return withContext(Dispatchers.IO) {
            val connection = URI(BASE_URL + path).toURL().openConnection() as HttpURLConnection
            try {
                connection.requestMethod = method
                connection.connectTimeout = 10000
                connection.readTimeout = 10000
                connection.setRequestProperty("Authorization", "Bearer $token")
                if (body != null) {
                    connection.doOutput = true
                    connection.setRequestProperty("Content-Type", "application/json")
                    connection.outputStream.use { it.write(body.toString().toByteArray()) }
                }

                val code = connection.responseCode
                val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
                if (code !in 200..299) {
                    throw ApiException(errorMessage(text) ?: "Request failed ($code).")
                }
                text
            } finally {
                connection.disconnect()
            }
        }
    }

    private fun errorMessage(text: String): String? = try {
        when (val message = JSONObject(text).opt("message")) {
            is String -> message
            is JSONArray -> (0 until message.length()).joinToString(", ") { message.getString(it) }
            else -> null
        }
    } catch (e: Exception) {
        null
    }
}
