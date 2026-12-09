package edu.fhnw.notebookandroid

import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URI
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/** A note as the API returns it. */
data class Note(
    val id: String,
    val title: String,
    val content: String,
    val color: String,
    val pinned: Boolean,
    val photoId: String?,
    val createdAt: String,
    val updatedAt: String
)

class ApiException(message: String) : Exception(message)

/** Talks to the NestJS /notes endpoints, sending the Firebase ID token with every request. */
object NotesApi {
    // 10.0.2.2 is the emulator's address for your Mac's localhost
    private const val BASE_URL = "http://10.0.2.2:3001"

    /** Most photos the API accepts, same as the server. */
    const val MAX_PHOTO_BYTES = 6 * 1024 * 1024

    /** Address of a photo. GET /photos/:id needs no token (its id can't be guessed). */
    fun photoUrl(photoId: String) = "$BASE_URL/photos/$photoId"

    suspend fun listNotes(): List<Note> {
        val array = JSONArray(sendJson("/notes", "GET"))
        return (0 until array.length()).map { array.getJSONObject(it).toNote() }
    }

    suspend fun createNote(title: String, content: String, color: String, pinned: Boolean): Note =
        JSONObject(sendJson("/notes", "POST", noteJson(title, content, color, pinned))).toNote()

    suspend fun updateNote(id: String, title: String, content: String, color: String, pinned: Boolean): Note =
        JSONObject(sendJson("/notes/$id", "PATCH", noteJson(title, content, color, pinned))).toNote()

    /** Pin or unpin: sends only { "pinned": ... }, so everything else is kept. */
    suspend fun setPinned(id: String, pinned: Boolean): Note =
        JSONObject(sendJson("/notes/$id", "PATCH", JSONObject().put("pinned", pinned))).toNote()

    suspend fun deleteNote(id: String) {
        sendJson("/notes/$id", "DELETE") // 204 No Content
    }

    /** Uploads or replaces a note's photo as a multipart form (field "photo"). */
    suspend fun uploadPhoto(id: String, jpeg: ByteArray): Note {
        val boundary = "PocketNotebook${System.currentTimeMillis()}"
        val body = send("/notes/$id/photo", "POST", "multipart/form-data; boundary=$boundary") { out ->
            out.write(
                ("--$boundary\r\n" +
                    "Content-Disposition: form-data; name=\"photo\"; filename=\"photo.jpg\"\r\n" +
                    "Content-Type: image/jpeg\r\n\r\n").toByteArray()
            )
            out.write(jpeg)
            out.write("\r\n--$boundary--\r\n".toByteArray())
        }
        return JSONObject(body).toNote()
    }

    suspend fun removePhoto(id: String): Note = JSONObject(sendJson("/notes/$id/photo", "DELETE")).toNote()

    // No owner or photoId: the API sets those itself
    private fun noteJson(title: String, content: String, color: String, pinned: Boolean) =
        JSONObject()
            .put("title", title)
            .put("content", content)
            .put("color", color)
            .put("pinned", pinned)

    // MongoDB calls the id "_id"
    private fun JSONObject.toNote() = Note(
        id = getString("_id"),
        title = optString("title"),
        content = optString("content"),
        color = optString("color", NoteColors.DEFAULT),
        pinned = optBoolean("pinned", false),
        photoId = if (isNull("photoId")) null else optString("photoId"),
        createdAt = optString("createdAt"),
        updatedAt = optString("updatedAt")
    )

    /** Gets a fresh Firebase ID token for the logged-in user. */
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

    private suspend fun sendJson(path: String, method: String, json: JSONObject? = null): String =
        if (json == null) send(path, method, null, null)
        else send(path, method, "application/json") { it.write(json.toString().toByteArray()) }

    /**
     * Sends a request with "Authorization: Bearer <token>" and returns the response body.
     * Throws ApiException with the server's message if the status isn't 2xx.
     */
    private suspend fun send(
        path: String,
        method: String,
        contentType: String?,
        writeBody: ((OutputStream) -> Unit)?
    ): String {
        val token = idToken()
        return withContext(Dispatchers.IO) {
            val connection = URI(BASE_URL + path).toURL().openConnection() as HttpURLConnection
            try {
                connection.requestMethod = method
                connection.connectTimeout = 10000
                connection.readTimeout = 20000
                connection.setRequestProperty("Authorization", "Bearer $token")
                if (writeBody != null) {
                    connection.doOutput = true
                    if (contentType != null) connection.setRequestProperty("Content-Type", contentType)
                    connection.outputStream.use(writeBody)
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

    /** NestJS errors look like {"message": "..."} or {"message": ["...", "..."]} */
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
