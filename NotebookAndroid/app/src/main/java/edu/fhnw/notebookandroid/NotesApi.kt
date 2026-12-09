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

/** A note as the API returns it. */
data class Note(
    val id: String,
    val title: String,
    val content: String,
    val createdAt: String,
    val updatedAt: String
)

class ApiException(message: String) : Exception(message)

/** Talks to the NestJS /notes endpoints, sending the Firebase ID token with every request. */
object NotesApi {
    // 10.0.2.2 is the emulator's address for your Mac's localhost
    private const val BASE_URL = "http://10.0.2.2:3001"

    suspend fun listNotes(): List<Note> {
        val array = JSONArray(send("/notes", "GET"))
        return (0 until array.length()).map { array.getJSONObject(it).toNote() }
    }

    suspend fun createNote(title: String, content: String): Note =
        JSONObject(send("/notes", "POST", noteJson(title, content))).toNote()

    suspend fun updateNote(id: String, title: String, content: String): Note =
        JSONObject(send("/notes/$id", "PATCH", noteJson(title, content))).toNote()

    suspend fun deleteNote(id: String) {
        send("/notes/$id", "DELETE") // 204 No Content
    }

    // No owner field: the API takes the owner from the token
    private fun noteJson(title: String, content: String) =
        JSONObject().put("title", title).put("content", content)

    // MongoDB calls the id "_id"
    private fun JSONObject.toNote() = Note(
        id = getString("_id"),
        title = optString("title"),
        content = optString("content"),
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

    /**
     * Sends a request with "Authorization: Bearer <token>" and returns the response body.
     * Throws ApiException with the server's message if the status isn't 2xx.
     */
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
