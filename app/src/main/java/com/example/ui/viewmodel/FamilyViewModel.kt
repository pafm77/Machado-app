package com.example.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.Family
import com.example.data.FamilyRepository
import com.example.data.InviteCode
import com.example.data.UserProfile
import com.example.data.friendlyFirestoreMessage
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

sealed interface SessionState {
    data object Loading : SessionState
    data class NeedsFamily(val profile: UserProfile?) : SessionState
    data class Ready(val profile: UserProfile, val family: Family) : SessionState
    data class Error(val message: String) : SessionState
}

@OptIn(ExperimentalCoroutinesApi::class)
class FamilyViewModel(
    private val repository: FamilyRepository,
    private val currentUserId: String,
) : ViewModel() {

    private val _isBusy = MutableStateFlow(false)
    val isBusy: StateFlow<Boolean> = _isBusy.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    private val _notice = MutableStateFlow<String?>(null)
    val notice: StateFlow<String?> = _notice.asStateFlow()

    init {
        viewModelScope.launch {
            repository.ensureUserProfile()
        }
    }

    val sessionState: StateFlow<SessionState> = repository.observeUserProfile(currentUserId)
        .flatMapLatest { profile ->
            val famId = profile?.familyId.orEmpty()
            if (famId.isBlank()) {
                flowOf<SessionState>(SessionState.NeedsFamily(profile))
            } else {
                repository.observeFamily(famId).map { family ->
                    if (family == null) SessionState.NeedsFamily(profile)
                    else SessionState.Ready(profile!!, family)
                }
            }
        }
        .catch { error ->
            val fsErr = generateSequence(error) { it.cause }
                .filterIsInstance<FirebaseFirestoreException>()
                .firstOrNull()
            if (fsErr == null && error is CancellationException) throw error
            emit(SessionState.Error(friendlyFirestoreMessage(fsErr ?: error)))
        }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000L),
            initialValue = SessionState.Loading,
        )

    val activeInvites: StateFlow<List<InviteCode>> = repository.observeMyInvites(currentUserId)
        .catch { error ->
            val fsErr = generateSequence(error) { it.cause }
                .filterIsInstance<FirebaseFirestoreException>()
                .firstOrNull()
            if (fsErr == null && error is CancellationException) throw error
            emit(emptyList())
        }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000L),
            initialValue = emptyList(),
        )

    fun clearError() { _errorMessage.value = null }
    fun clearNotice() { _notice.value = null }

    fun createFamily(familyName: String, ownerName: String, babyName: String) {
        viewModelScope.launch {
            _isBusy.value = true
            _errorMessage.value = null
            repository.createFamily(familyName, ownerName, babyName)
                .onFailure { _errorMessage.value = friendlyFirestoreMessage(it) }
            _isBusy.value = false
        }
    }

    fun joinFamily(code: String, myName: String) {
        viewModelScope.launch {
            _isBusy.value = true
            _errorMessage.value = null
            repository.joinFamilyWithCode(code, myName)
                .onFailure { _errorMessage.value = friendlyFirestoreMessage(it) }
            _isBusy.value = false
        }
    }

    fun generateInvite(family: Family) {
        viewModelScope.launch {
            _isBusy.value = true
            repository.generateInviteCode(family)
                .onSuccess { code -> _notice.value = "Código gerado: $code" }
                .onFailure { _notice.value = friendlyFirestoreMessage(it) }
            _isBusy.value = false
        }
    }

    fun revokeInvite(code: String) {
        viewModelScope.launch {
            repository.revokeInvite(code)
                .onSuccess { _notice.value = "Convite anulado." }
                .onFailure { _notice.value = friendlyFirestoreMessage(it) }
        }
    }

    fun updateFamilyDetails(familyId: String, name: String, babyName: String) {
        viewModelScope.launch {
            _isBusy.value = true
            repository.updateFamilyDetails(familyId, name, babyName)
                .onSuccess { _notice.value = "Dados da família atualizados." }
                .onFailure { _notice.value = friendlyFirestoreMessage(it) }
            _isBusy.value = false
        }
    }
}
