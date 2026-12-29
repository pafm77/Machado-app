package com.example.data

import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import org.json.JSONArray
import org.json.JSONObject

enum class OperationType(val value: String) {
    CREATE("create"),
    UPDATE("update"),
    DELETE("delete"),
    LIST("list"),
    GET("get"),
    WRITE("write"),
}

fun handleFirestoreError(
    exception: Throwable,
    operationType: OperationType,
    path: String?,
): String {
    val causes = generateSequence(exception) { it.cause }
    val rootError = causes.firstOrNull { it is FirebaseFirestoreException }
        ?: causes.firstOrNull { it !is CancellationException }
        ?: exception

    val currentUser = Firebase.auth.currentUser
    val providerInfoList = currentUser?.providerData?.map { provider ->
        JSONObject().apply {
            put("providerId", provider.providerId)
            put("email", provider.email)
        }
    } ?: emptyList()

    val authInfoJson = JSONObject().apply {
        put("userId", currentUser?.uid)
        put("email", currentUser?.email)
        put("emailVerified", currentUser?.isEmailVerified)
        put("tenantId", currentUser?.tenantId)
        put("providerInfo", JSONArray(providerInfoList))
    }

    val errorInfoJson = JSONObject().apply {
        put("error", rootError.message ?: rootError.toString())
        put("operationType", operationType.value)
        put("path", path)
        put("authInfo", authInfoJson)
    }

    val jsonString = errorInfoJson.toString()
    Log.e("FirestoreError", "Firestore Error: $jsonString")
    return jsonString
}

fun friendlyFirestoreMessage(exception: Throwable): String {
    val fsErr = generateSequence(exception) { it.cause }
        .filterIsInstance<FirebaseFirestoreException>()
        .firstOrNull()
    val raw = (fsErr?.message ?: exception.message ?: "").lowercase()
    return when {
        fsErr?.code == FirebaseFirestoreException.Code.PERMISSION_DENIED ->
            "Sem permissão para esta ação. Verifica a tua conta ou família."
        fsErr?.code == FirebaseFirestoreException.Code.UNAVAILABLE || raw.contains("offline") ->
            "Sem ligação à internet. Tenta novamente quando estiveres online."
        raw.contains("quota exceeded") ->
            "Limite diário do Firestore atingido. O limite repõe-se amanhã."
        fsErr?.code == FirebaseFirestoreException.Code.NOT_FOUND ->
            "Registo não encontrado."
        exception is IllegalArgumentException ->
            exception.message ?: "Dados inválidos."
        else ->
            "Não foi possível guardar. Tenta novamente."
    }
}
