package com.example.ui.auth

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Backspace
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.PhoneIphone
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.data.PinLockPreferences
import com.example.data.PinVerifyResult
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun PinSetupScreen(
    initialPhone: String = "",
    isChangingExisting: Boolean = false,
    onSave: suspend (phone: String, pin: String) -> Result<Unit>,
    onSkipOrCancel: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    if (isChangingExisting) {
        BackHandler(onBack = onSkipOrCancel)
    }
    var phone by remember(initialPhone) { mutableStateOf(initialPhone) }
    var firstPin by remember { mutableStateOf("") }
    var confirmPin by remember { mutableStateOf("") }
    var confirming by remember { mutableStateOf(false) }
    var isSaving by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val activePin = if (confirming) confirmPin else firstPin

    fun handleDigit(digit: String) {
        if (isSaving) return
        errorMessage = null
        if (!confirming) {
            if (firstPin.length < 4) {
                val next = firstPin + digit
                firstPin = next
                if (next.length == 4) {
                    val normalized = PinLockPreferences.normalizePhone(phone)
                    if (!PinLockPreferences.isValidPhone(normalized)) {
                        errorMessage = "Primeiro escreve o teu número de telemóvel (9 dígitos)."
                        firstPin = ""
                    } else {
                        confirming = true
                    }
                }
            }
        } else {
            if (confirmPin.length < 4) {
                val next = confirmPin + digit
                confirmPin = next
                if (next.length == 4) {
                    if (next != firstPin) {
                        errorMessage = "Os dois PINs não coincidem. Tenta novamente."
                        firstPin = ""
                        confirmPin = ""
                        confirming = false
                    } else {
                        isSaving = true
                        scope.launch {
                            val res = onSave(phone, next)
                            isSaving = false
                            res.onFailure { err ->
                                errorMessage = err.localizedMessage ?: "Não foi possível guardar o PIN."
                                firstPin = ""
                                confirmPin = ""
                                confirming = false
                            }
                        }
                    }
                }
            }
        }
    }

    fun handleBackspace() {
        if (isSaving) return
        errorMessage = null
        if (confirming) {
            if (confirmPin.isNotEmpty()) {
                confirmPin = confirmPin.dropLast(1)
            } else {
                confirming = false
                firstPin = firstPin.dropLast(1)
            }
        } else if (firstPin.isNotEmpty()) {
            firstPin = firstPin.dropLast(1)
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 440.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (isChangingExisting) {
                        IconButton(onClick = onSkipOrCancel) {
                            Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Voltar")
                        }
                    } else {
                        Text(
                            text = "Machado's Family",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(
                        onClick = onSkipOrCancel,
                        modifier = Modifier.testTag("pin_setup_skip_button"),
                    ) {
                        Text(if (isChangingExisting) "Cancelar" else "Agora não")
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.size(56.dp),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Rounded.PhoneIphone,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onPrimaryContainer,
                            modifier = Modifier.size(26.dp),
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                Text(
                    text = if (confirming) "Confirma o PIN de 4 dígitos" else "Telemóvel e PIN",
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = if (confirming) {
                        "Introduz novamente os 4 dígitos para confirmar."
                    } else {
                        "Define o teu número de telemóvel e um PIN de 4 dígitos para entrar rapidamente no dia a dia."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )

                Spacer(modifier = Modifier.height(22.dp))

                OutlinedTextField(
                    value = phone,
                    onValueChange = { raw ->
                        phone = raw.filter { it.isDigit() || it == '+' || it == ' ' }.take(18)
                        errorMessage = null
                    },
                    enabled = !confirming && !isSaving,
                    label = { Text("Número de telemóvel") },
                    prefix = { Text("+351 ") },
                    placeholder = { Text("912 345 678") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("pin_setup_phone_input"),
                )

                Spacer(modifier = Modifier.height(22.dp))

                PinDotsRow(
                    filledCount = activePin.length,
                    isLoading = isSaving,
                )

                if (errorMessage != null) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Surface(
                        color = MaterialTheme.colorScheme.errorContainer,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.ErrorOutline,
                                contentDescription = "Aviso",
                                tint = MaterialTheme.colorScheme.onErrorContainer,
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = errorMessage!!,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onErrorContainer,
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(22.dp))

                PinNumericKeypad(
                    enabled = !isSaving,
                    onDigit = ::handleDigit,
                    onClear = {
                        firstPin = ""
                        confirmPin = ""
                        confirming = false
                        errorMessage = null
                    },
                    onBackspace = ::handleBackspace,
                )
            }
        }
    }
}

@Composable
fun PinUnlockScreen(
    defaultPhone: String,
    initialLockedSeconds: Int = 0,
    onVerify: suspend (phone: String, pin: String) -> PinVerifyResult,
    onResetAndSignOut: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var phone by remember(defaultPhone) { mutableStateOf(defaultPhone) }
    var pin by remember { mutableStateOf("") }
    var isVerifying by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var lockedSeconds by remember(initialLockedSeconds) { mutableIntStateOf(initialLockedSeconds) }

    LaunchedEffect(lockedSeconds) {
        if (lockedSeconds > 0) {
            delay(1000L)
            lockedSeconds -= 1
        }
    }

    fun submitPin(candidatePin: String) {
        isVerifying = true
        scope.launch {
            val result = onVerify(phone, candidatePin)
            isVerifying = false
            when (result) {
                PinVerifyResult.Success -> {
                    errorMessage = null
                }
                is PinVerifyResult.InvalidCredentials -> {
                    pin = ""
                    errorMessage = "Telemóvel ou PIN incorreto. Restam ${result.remainingAttempts} tentativas."
                }
                is PinVerifyResult.LockedOut -> {
                    pin = ""
                    lockedSeconds = result.remainingSeconds
                    errorMessage = "Demasiadas tentativas. Aguarda ${result.remainingSeconds}s."
                }
            }
        }
    }

    fun handleDigit(digit: String) {
        if (isVerifying || lockedSeconds > 0) return
        if (pin.length < 4) {
            errorMessage = null
            val next = pin + digit
            pin = next
            if (next.length == 4) {
                submitPin(next)
            }
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 440.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Surface(
                    shape = CircleShape,
                    color = MaterialTheme.colorScheme.primaryContainer,
                    modifier = Modifier.size(56.dp),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(
                            imageVector = Icons.Rounded.Lock,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onPrimaryContainer,
                            modifier = Modifier.size(26.dp),
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                Text(
                    text = "Machado's Family",
                    style = MaterialTheme.typography.displayMedium,
                    color = MaterialTheme.colorScheme.onBackground,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Entra com o teu telemóvel e PIN de 4 dígitos",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )

                Spacer(modifier = Modifier.height(22.dp))

                OutlinedTextField(
                    value = phone,
                    onValueChange = { raw ->
                        phone = raw.filter { it.isDigit() || it == '+' || it == ' ' }.take(18)
                        errorMessage = null
                    },
                    enabled = !isVerifying && lockedSeconds == 0,
                    label = { Text("Telemóvel") },
                    prefix = { Text("+351 ") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("pin_unlock_phone_input"),
                )

                Spacer(modifier = Modifier.height(22.dp))

                PinDotsRow(
                    filledCount = pin.length,
                    isLoading = isVerifying,
                )

                if (lockedSeconds > 0) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Surface(
                        color = MaterialTheme.colorScheme.errorContainer,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Lock,
                                contentDescription = "Bloqueado",
                                tint = MaterialTheme.colorScheme.onErrorContainer,
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = "Acesso pausado por segurança. Tenta novamente em ${lockedSeconds}s.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onErrorContainer,
                            )
                        }
                    }
                } else if (errorMessage != null) {
                    Spacer(modifier = Modifier.height(14.dp))
                    Surface(
                        color = MaterialTheme.colorScheme.errorContainer,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.ErrorOutline,
                                contentDescription = "Erro",
                                tint = MaterialTheme.colorScheme.onErrorContainer,
                                modifier = Modifier.size(18.dp),
                            )
                            Text(
                                text = errorMessage!!,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onErrorContainer,
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(22.dp))

                PinNumericKeypad(
                    enabled = !isVerifying && lockedSeconds == 0,
                    onDigit = ::handleDigit,
                    onClear = {
                        pin = ""
                        errorMessage = null
                    },
                    onBackspace = {
                        if (pin.isNotEmpty()) pin = pin.dropLast(1)
                    },
                )

                Spacer(modifier = Modifier.height(18.dp))

                TextButton(
                    onClick = onResetAndSignOut,
                    modifier = Modifier.testTag("pin_forgot_reset_button"),
                ) {
                    Text("Esqueci o PIN · Entrar com Google")
                }
            }
        }
    }
}

@Composable
private fun PinDotsRow(
    filledCount: Int,
    isLoading: Boolean,
) {
    if (isLoading) {
        Box(modifier = Modifier.height(54.dp), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(
                modifier = Modifier.size(28.dp),
                strokeWidth = 2.5.dp,
                color = MaterialTheme.colorScheme.primary,
            )
        }
        return
    }
    Row(
        horizontalArrangement = Arrangement.spacedBy(14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        repeat(4) { idx ->
            val filled = idx < filledCount
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = if (filled) MaterialTheme.colorScheme.primaryContainer
                else MaterialTheme.colorScheme.surfaceContainerLow,
                border = BorderStroke(
                    width = 1.dp,
                    color = if (filled) MaterialTheme.colorScheme.primary
                    else MaterialTheme.colorScheme.outlineVariant,
                ),
                modifier = Modifier.size(54.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    if (filled) {
                        Box(
                            modifier = Modifier
                                .size(12.dp)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.primary),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PinNumericKeypad(
    enabled: Boolean,
    onDigit: (String) -> Unit,
    onClear: () -> Unit,
    onBackspace: () -> Unit,
) {
    val rows = listOf(
        listOf("1", "2", "3"),
        listOf("4", "5", "6"),
        listOf("7", "8", "9"),
    )
    Column(
        verticalArrangement = Arrangement.spacedBy(12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.fillMaxWidth(),
    ) {
        rows.forEach { row ->
            Row(
                horizontalArrangement = Arrangement.spacedBy(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                row.forEach { digit ->
                    KeypadDigitButton(
                        label = digit,
                        enabled = enabled,
                        onClick = { onDigit(digit) },
                    )
                }
            }
        }
        Row(
            horizontalArrangement = Arrangement.spacedBy(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Surface(
                onClick = onClear,
                enabled = enabled,
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                modifier = Modifier
                    .size(68.dp)
                    .testTag("pin_key_clear"),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(
                        text = "C",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            KeypadDigitButton(
                label = "0",
                enabled = enabled,
                onClick = { onDigit("0") },
            )
            Surface(
                onClick = onBackspace,
                enabled = enabled,
                shape = CircleShape,
                color = MaterialTheme.colorScheme.surfaceContainerLow,
                modifier = Modifier
                    .size(68.dp)
                    .testTag("pin_key_backspace"),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.Backspace,
                        contentDescription = "Apagar dígito",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(22.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun KeypadDigitButton(
    label: String,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    Surface(
        onClick = onClick,
        enabled = enabled,
        shape = CircleShape,
        color = MaterialTheme.colorScheme.surfaceContainerLowest,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.7f)),
        modifier = Modifier
            .size(68.dp)
            .testTag("pin_key_$label"),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = label,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground,
            )
        }
    }
}
