package com.example.data

import android.content.Context
import android.util.Base64
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

private val Context.pinLockDataStore by preferencesDataStore(name = "machados_pin_prefs")

data class PinLockConfig(
    val configured: Boolean = false,
    val enabled: Boolean = false,
    val normalizedPhone: String = "",
    val failedAttempts: Int = 0,
    val lockedUntilMs: Long = 0L,
) {
    val formattedPhone: String
        get() = PinLockPreferences.formatPhoneForDisplay(normalizedPhone)

    val maskedPhone: String
        get() = PinLockPreferences.maskPhoneForDisplay(normalizedPhone)
}

sealed class PinVerifyResult {
    data object Success : PinVerifyResult()
    data class InvalidCredentials(val remainingAttempts: Int) : PinVerifyResult()
    data class LockedOut(val remainingSeconds: Int) : PinVerifyResult()
}

class PinLockPreferences(private val context: Context) {

    private fun configuredKey(uid: String) = booleanPreferencesKey("configured_$uid")
    private fun enabledKey(uid: String) = booleanPreferencesKey("enabled_$uid")
    private fun phoneKey(uid: String) = stringPreferencesKey("phone_$uid")
    private fun saltKey(uid: String) = stringPreferencesKey("salt_$uid")
    private fun hashKey(uid: String) = stringPreferencesKey("hash_$uid")
    private fun attemptsKey(uid: String) = intPreferencesKey("attempts_$uid")
    private fun lockedUntilKey(uid: String) = longPreferencesKey("locked_until_$uid")

    fun observeConfig(uid: String): Flow<PinLockConfig> =
        context.pinLockDataStore.data.map { prefs ->
            PinLockConfig(
                configured = prefs[configuredKey(uid)] ?: false,
                enabled = prefs[enabledKey(uid)] ?: false,
                normalizedPhone = prefs[phoneKey(uid)].orEmpty(),
                failedAttempts = prefs[attemptsKey(uid)] ?: 0,
                lockedUntilMs = prefs[lockedUntilKey(uid)] ?: 0L,
            )
        }

    suspend fun savePhoneAndPin(
        uid: String,
        rawPhone: String,
        pin: String,
    ): Result<Unit> = runCatching {
        val normalized = normalizePhone(rawPhone)
        require(isValidPhone(normalized)) { "Indica um número de telemóvel válido (mínimo 9 dígitos)." }
        require(pin.matches(Regex("^\\d{4}$"))) { "O PIN deve ter exatamente 4 dígitos." }

        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val hash = derivePinHash(uid, normalized, pin, salt)

        context.pinLockDataStore.edit { prefs ->
            prefs[configuredKey(uid)] = true
            prefs[enabledKey(uid)] = true
            prefs[phoneKey(uid)] = normalized
            prefs[saltKey(uid)] = Base64.encodeToString(salt, Base64.NO_WRAP)
            prefs[hashKey(uid)] = Base64.encodeToString(hash, Base64.NO_WRAP)
            prefs[attemptsKey(uid)] = 0
            prefs[lockedUntilKey(uid)] = 0L
        }
    }

    suspend fun skipSetupForNow(uid: String) {
        context.pinLockDataStore.edit { prefs ->
            prefs[configuredKey(uid)] = true
            prefs[enabledKey(uid)] = false
        }
    }

    suspend fun disablePin(uid: String) {
        context.pinLockDataStore.edit { prefs ->
            prefs[configuredKey(uid)] = true
            prefs[enabledKey(uid)] = false
            prefs[attemptsKey(uid)] = 0
            prefs[lockedUntilKey(uid)] = 0L
        }
    }

    suspend fun clearForUser(uid: String) {
        context.pinLockDataStore.edit { prefs ->
            prefs.remove(configuredKey(uid))
            prefs.remove(enabledKey(uid))
            prefs.remove(phoneKey(uid))
            prefs.remove(saltKey(uid))
            prefs.remove(hashKey(uid))
            prefs.remove(attemptsKey(uid))
            prefs.remove(lockedUntilKey(uid))
        }
    }

    suspend fun verifyPhoneAndPin(
        uid: String,
        rawPhone: String,
        pin: String,
    ): PinVerifyResult {
        val prefs = context.pinLockDataStore.data.first()
        val now = System.currentTimeMillis()
        val lockedUntil = prefs[lockedUntilKey(uid)] ?: 0L
        if (lockedUntil > now) {
            val seconds = ((lockedUntil - now + 999L) / 1000L).toInt().coerceAtLeast(1)
            return PinVerifyResult.LockedOut(seconds)
        }

        val storedPhone = prefs[phoneKey(uid)].orEmpty()
        val saltB64 = prefs[saltKey(uid)].orEmpty()
        val hashB64 = prefs[hashKey(uid)].orEmpty()
        if (storedPhone.isBlank() || saltB64.isBlank() || hashB64.isBlank()) {
            return PinVerifyResult.InvalidCredentials(MAX_ATTEMPTS)
        }

        val normalizedInput = normalizePhone(rawPhone)
        val salt = Base64.decode(saltB64, Base64.NO_WRAP)
        val storedHash = Base64.decode(hashB64, Base64.NO_WRAP)
        val candidateHash = derivePinHash(uid, normalizedInput, pin, salt)

        val phoneMatches = normalizedInput == storedPhone
        val pinMatches = MessageDigest.isEqual(candidateHash, storedHash)

        return if (phoneMatches && pinMatches) {
            context.pinLockDataStore.edit { p ->
                p[attemptsKey(uid)] = 0
                p[lockedUntilKey(uid)] = 0L
            }
            PinVerifyResult.Success
        } else {
            val nextAttempts = (prefs[attemptsKey(uid)] ?: 0) + 1
            if (nextAttempts >= MAX_ATTEMPTS) {
                val lockUntil = System.currentTimeMillis() + LOCKOUT_MS
                context.pinLockDataStore.edit { p ->
                    p[attemptsKey(uid)] = 0
                    p[lockedUntilKey(uid)] = lockUntil
                }
                PinVerifyResult.LockedOut((LOCKOUT_MS / 1000L).toInt())
            } else {
                context.pinLockDataStore.edit { p ->
                    p[attemptsKey(uid)] = nextAttempts
                }
                PinVerifyResult.InvalidCredentials(MAX_ATTEMPTS - nextAttempts)
            }
        }
    }

    private suspend fun derivePinHash(
        uid: String,
        normalizedPhone: String,
        pin: String,
        salt: ByteArray,
    ): ByteArray = withContext(Dispatchers.Default) {
        val secret = "$uid|$normalizedPhone|$pin".toCharArray()
        val spec = PBEKeySpec(secret, salt, PBKDF2_ITERATIONS, HASH_BITS)
        try {
            SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec)
                .encoded
        } finally {
            spec.clearPassword()
            secret.fill('\u0000')
        }
    }

    companion object {
        private const val PBKDF2_ITERATIONS = 120_000
        private const val HASH_BITS = 256
        private const val MAX_ATTEMPTS = 5
        private const val LOCKOUT_MS = 30_000L

        fun normalizePhone(raw: String): String {
            var digits = raw.filter { it.isDigit() }
            if (digits.startsWith("00351") && digits.length == 14) {
                digits = digits.removePrefix("00351")
            } else if (digits.startsWith("351") && digits.length == 12) {
                digits = digits.removePrefix("351")
            }
            return digits
        }

        fun isValidPhone(normalized: String): Boolean =
            normalized.length in 9..15

        fun formatPhoneForDisplay(normalized: String): String {
            if (normalized.length == 9) {
                return "${normalized.substring(0, 3)} ${normalized.substring(3, 6)} ${normalized.substring(6, 9)}"
            }
            return normalized
        }

        fun maskPhoneForDisplay(normalized: String): String {
            if (normalized.length < 4) return normalized
            val tail = normalized.takeLast(3)
            return "+351 ••• ••• $tail"
        }
    }
}
