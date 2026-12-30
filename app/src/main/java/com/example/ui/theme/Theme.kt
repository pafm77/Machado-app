package com.example.ui.theme

import android.app.Activity
import android.graphics.drawable.ColorDrawable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat

/**
 * Retained for non-destructive compatibility with previously stored preferences.
 * Any value always resolves to the permanent Monochrome Dark theme.
 */
enum class ThemeMode {
    SYSTEM, LIGHT, DARK
}

private val MonochromeDarkColors = darkColorScheme(
    primary = MonoHighlight,
    onPrimary = MonoDeepBlack,
    primaryContainer = MonoElevated,
    onPrimaryContainer = MonoHighlight,
    secondary = MonoTextPrimary,
    onSecondary = MonoDeepBlack,
    secondaryContainer = MonoCard,
    onSecondaryContainer = MonoTextPrimary,
    tertiary = MonoTextSecondary,
    onTertiary = MonoDeepBlack,
    tertiaryContainer = MonoElevated,
    onTertiaryContainer = MonoTextPrimary,
    background = MonoBackground,
    onBackground = MonoTextPrimary,
    surface = MonoBackground,
    onSurface = MonoTextPrimary,
    surfaceVariant = MonoElevated,
    onSurfaceVariant = MonoTextSecondary,
    surfaceContainerLowest = MonoCard,
    surfaceContainerLow = MonoCard,
    surfaceContainer = MonoElevated,
    surfaceContainerHigh = MonoElevated,
    surfaceContainerHighest = MonoOutline,
    outline = MonoOutline,
    outlineVariant = MonoOutline,
    // Strictly achromatic error/warning feedback (communicated via icon, border & contrast).
    error = MonoHighlight,
    onError = MonoDeepBlack,
    errorContainer = MonoElevated,
    onErrorContainer = MonoHighlight,
    inverseSurface = MonoTextPrimary,
    inverseOnSurface = MonoDeepBlack,
    inversePrimary = MonoBackground,
    scrim = MonoDeepBlack,
)

val NossoShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

@Composable
fun Nosso2027Theme(
    @Suppress("UNUSED_PARAMETER") themeMode: ThemeMode = ThemeMode.DARK,
    content: @Composable () -> Unit,
) {
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                window.setBackgroundDrawable(ColorDrawable(MonoBackground.toArgb()))
                val controller = WindowCompat.getInsetsController(window, view)
                controller.isAppearanceLightStatusBars = false
                controller.isAppearanceLightNavigationBars = false
            }
        }
    }

    MaterialTheme(
        colorScheme = MonochromeDarkColors,
        typography = Typography,
        shapes = NossoShapes,
        content = content,
    )
}
