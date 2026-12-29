package com.example.data

import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import java.security.SecureRandom

class FamilyRepository(private val db: FirebaseFirestore) {

    private val auth = Firebase.auth
    private val random = SecureRandom()

    private fun requireUserId(): String =
        auth.currentUser?.uid
            ?: throw IllegalStateException("Sessão iniciada com Google obrigatória.")

    fun observeUserProfile(userId: String): Flow<UserProfile?> =
        db.collection("users").document(userId)
            .snapshots()
            .map { snapshot ->
                if (!snapshot.exists()) null
                else snapshot.toObject(UserProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            }
            .catch { error ->
                logFlowErrorIfActive(error, OperationType.GET, "users/$userId", userId)
                throw error
            }

    fun observeFamily(familyId: String): Flow<Family?> =
        db.collection("families").document(familyId)
            .snapshots()
            .map { snapshot ->
                if (!snapshot.exists()) null
                else snapshot.toObject(Family::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            }
            .catch { error ->
                val uid = auth.currentUser?.uid
                if (uid != null) {
                    logFlowErrorIfActive(error, OperationType.GET, "families/$familyId", uid)
                }
                throw error
            }

    fun observeMyInvites(userId: String): Flow<List<InviteCode>> =
        db.collection("invites")
            .whereArrayContains("memberUids", userId)
            .snapshots()
            .map { snapshot ->
                snapshot.toObjects(InviteCode::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .filter { !it.used }
            }
            .catch { error ->
                logFlowErrorIfActive(error, OperationType.LIST, "invites", userId)
                throw error
            }

    suspend fun ensureUserProfile(): Result<Unit> {
        val uid = auth.currentUser?.uid ?: return Result.failure(IllegalStateException("Sem sessão."))
        val user = auth.currentUser!!
        val path = "users/$uid"
        return try {
            val docRef = db.collection("users").document(uid)
            val snap = docRef.get().await()
            val displayName = (user.displayName?.trim()?.take(80)).orEmpty().ifBlank { "Membro" }
            val email = user.email?.trim()?.take(160)
            val photoUrl = user.photoUrl?.toString()?.take(500)
            if (!snap.exists()) {
                val payload = buildMap<String, Any> {
                    put("userId", uid)
                    put("displayName", displayName)
                    if (!email.isNullOrBlank()) put("email", email)
                    if (!photoUrl.isNullOrBlank()) put("photoUrl", photoUrl)
                    put("createdAt", FieldValue.serverTimestamp())
                    put("updatedAt", FieldValue.serverTimestamp())
                }
                docRef.set(payload).await()
            } else {
                val update = buildMap<String, Any> {
                    put("displayName", displayName)
                    if (!email.isNullOrBlank()) put("email", email)
                    if (!photoUrl.isNullOrBlank()) put("photoUrl", photoUrl)
                    put("updatedAt", FieldValue.serverTimestamp())
                }
                docRef.update(update).await()
            }
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, path)
            Result.failure(e)
        }
    }

    suspend fun createFamily(
        familyName: String,
        ownerName: String,
        babyName: String,
    ): Result<String> {
        var path = "families"
        return try {
            val uid = requireUserId()
            val cleanFamily = familyName.trim().take(60)
            val cleanOwner = ownerName.trim().take(80)
            val cleanBaby = babyName.trim().take(60)
            require(cleanFamily.isNotEmpty()) { "Indica o nome da família." }
            require(cleanOwner.isNotEmpty()) { "Indica o teu nome." }

            val familyRef = db.collection("families").document()
            val userRef = db.collection("users").document(uid)
            val userSnap = userRef.get().await()
            path = familyRef.path

            val batch = db.batch()
            val familyData = buildMap<String, Any> {
                put("name", cleanFamily)
                put("ownerUid", uid)
                put("ownerName", cleanOwner)
                put("memberUids", listOf(uid))
                if (cleanBaby.isNotEmpty()) put("babyName", cleanBaby)
                put("createdAt", FieldValue.serverTimestamp())
                put("updatedAt", FieldValue.serverTimestamp())
            }
            batch.set(familyRef, familyData)

            if (userSnap.exists()) {
                batch.update(
                    userRef,
                    mapOf(
                        "displayName" to cleanOwner,
                        "familyId" to familyRef.id,
                        "updatedAt" to FieldValue.serverTimestamp(),
                    ),
                )
            } else {
                val userData = buildMap<String, Any> {
                    put("userId", uid)
                    put("displayName", cleanOwner)
                    auth.currentUser?.email?.takeIf { it.isNotBlank() }?.let { put("email", it.take(160)) }
                    put("familyId", familyRef.id)
                    put("createdAt", FieldValue.serverTimestamp())
                    put("updatedAt", FieldValue.serverTimestamp())
                }
                batch.set(userRef, userData)
            }

            batch.commit().await()
            Result.success(familyRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun generateInviteCode(family: Family): Result<String> {
        var path = "invites"
        return try {
            val uid = requireUserId()
            require(family.ownerUid == uid) { "Apenas quem criou a família pode gerar convites." }
            require(family.memberUids.size < 2) { "A família já tem os 2 membros." }

            val code = randomInviteCode()
            val inviteRef = db.collection("invites").document(code)
            path = inviteRef.path

            val payload = mapOf(
                "code" to code,
                "familyId" to family.id,
                "familyName" to family.name.take(60),
                "createdByUid" to uid,
                "memberUids" to listOf(uid),
                "used" to false,
                "createdAt" to FieldValue.serverTimestamp(),
                "updatedAt" to FieldValue.serverTimestamp(),
            )
            inviteRef.set(payload).await()
            Result.success(code)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, path)
            Result.failure(e)
        }
    }

    suspend fun revokeInvite(code: String): Result<Unit> {
        val path = "invites/$code"
        return try {
            requireUserId()
            db.collection("invites").document(code).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    suspend fun joinFamilyWithCode(rawCode: String, myName: String): Result<String> {
        val cleanCode = rawCode.trim().uppercase().replace(" ", "").replace("-", "")
        var path = "invites/$cleanCode"
        return try {
            val uid = requireUserId()
            val cleanName = myName.trim().take(80)
            require(cleanCode.matches(Regex("^[A-Z0-9]{8}$"))) {
                "O código deve ter 8 letras ou números."
            }
            require(cleanName.isNotEmpty()) { "Indica o teu nome." }

            val inviteRef = db.collection("invites").document(cleanCode)
            val inviteSnap = inviteRef.get().await()
            if (!inviteSnap.exists()) {
                return Result.failure(IllegalArgumentException("Código de convite não encontrado."))
            }
            val invite = inviteSnap.toObject(
                InviteCode::class.java,
                DocumentSnapshot.ServerTimestampBehavior.ESTIMATE,
            ) ?: return Result.failure(IllegalArgumentException("Código inválido."))

            if (invite.used) {
                return Result.failure(IllegalArgumentException("Este código já foi utilizado."))
            }
            if (invite.createdByUid == uid) {
                return Result.failure(IllegalArgumentException("Este código pertence à tua própria família."))
            }

            val familyRef = db.collection("families").document(invite.familyId)
            val userRef = db.collection("users").document(uid)
            val userSnap = userRef.get().await()
            path = familyRef.path

            val batch = db.batch()
            batch.update(
                inviteRef,
                mapOf(
                    "used" to true,
                    "usedByUid" to uid,
                    "memberUids" to listOf(invite.createdByUid, uid),
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            )
            batch.update(
                familyRef,
                mapOf(
                    "memberUids" to listOf(invite.createdByUid, uid),
                    "partnerUid" to uid,
                    "partnerName" to cleanName,
                    "lastInviteCode" to cleanCode,
                    "updatedAt" to FieldValue.serverTimestamp(),
                ),
            )
            if (userSnap.exists()) {
                batch.update(
                    userRef,
                    mapOf(
                        "displayName" to cleanName,
                        "familyId" to invite.familyId,
                        "updatedAt" to FieldValue.serverTimestamp(),
                    ),
                )
            } else {
                val userData = buildMap<String, Any> {
                    put("userId", uid)
                    put("displayName", cleanName)
                    auth.currentUser?.email?.takeIf { it.isNotBlank() }?.let { put("email", it.take(160)) }
                    put("familyId", invite.familyId)
                    put("createdAt", FieldValue.serverTimestamp())
                    put("updatedAt", FieldValue.serverTimestamp())
                }
                batch.set(userRef, userData)
            }
            batch.commit().await()
            Result.success(invite.familyId)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    suspend fun updateFamilyDetails(
        familyId: String,
        name: String,
        babyName: String,
    ): Result<Unit> {
        val path = "families/$familyId"
        return try {
            requireUserId()
            val cleanName = name.trim().take(60)
            require(cleanName.isNotEmpty()) { "O nome da família é obrigatório." }
            val update = buildMap<String, Any> {
                put("name", cleanName)
                put("babyName", babyName.trim().take(60))
                put("updatedAt", FieldValue.serverTimestamp())
            }
            db.collection("families").document(familyId).update(update).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, path)
            Result.failure(e)
        }
    }

    private fun randomInviteCode(): String {
        val chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return buildString(8) {
            repeat(8) { append(chars[random.nextInt(chars.length)]) }
        }
    }

    private fun logFlowErrorIfActive(
        error: Throwable,
        op: OperationType,
        path: String,
        uid: String,
    ) {
        val fsError = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
        if (fsError == null && error is CancellationException) return
        val ex = fsError ?: (error as? Exception) ?: return
        if (auth.currentUser?.uid == uid) {
            handleFirestoreError(ex, op, path)
        }
    }
}
