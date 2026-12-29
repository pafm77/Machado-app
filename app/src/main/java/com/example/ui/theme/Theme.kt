package com.example.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat

enum class ThemeMode {
    SYSTEM, LIGHT, DARK
}

private val LightColors = lightColorScheme(
    primary = NeutralPrimaryLight,
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = NeutralPrimaryContainerLight,
    onPrimaryContainer = OnNeutralPrimaryContainerLight,
    secondary = NeutralSecondaryLight,
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = NeutralSecondaryContainerLight,
    onSecondaryContainer = OnNeutralSecondaryContainerLight,
    tertiary = NeutralTertiaryLight,
    onTertiary = Color(0xFFFFFFFF),
    tertiaryContainer = NeutralTertiaryContainerLight,
    onTertiaryContainer = OnNeutralTertiaryContainerLight,
    background = NeutralBackgroundLight,
    onBackground = CharcoalInkLight,
    surface = NeutralSurfaceLight,
    onSurface = CharcoalInkLight,
    surfaceVariant = NeutralContainerHighLight,
    onSurfaceVariant = StoneMutedLight,
    surfaceContainerLowest = NeutralContainerLowestLight,
    surfaceContainerLow = NeutralContainerLowLight,
    surfaceContainer = NeutralContainerLight,
    surfaceContainerHigh = NeutralContainerHighLight,
    surfaceContainerHighest = NeutralContainerHighestLight,
    outline = NeutralOutlineLight,
    outlineVariant = NeutralOutlineVariantLight,
    error = ErrorLight,
    onError = Color(0xFFFFFFFF),
    errorContainer = ErrorContainerLight,
    onErrorContainer = Color(0xFF410E0B),
)

private val DarkColors = darkColorScheme(
    primary = NeutralPrimaryDark,
    onPrimary = OnNeutralPrimaryDark,
    primaryContainer = NeutralPrimaryContainerDark,
    onPrimaryContainer = OnNeutralPrimaryContainerDark,
    secondary = NeutralSecondaryDark,
    onSecondary = OnNeutralSecondaryDark,
    secondaryContainer = NeutralSecondaryContainerDark,
    onSecondaryContainer = OnNeutralSecondaryContainerDark,
    tertiary = NeutralTertiaryDark,
    onTertiary = OnNeutralTertiaryDark,
    tertiaryContainer = NeutralTertiaryContainerDark,
    onTertiaryContainer = OnNeutralTertiaryContainerDark,
    background = NeutralBackgroundDark,
    onBackground = AlabasterInkDark,
    surface = NeutralSurfaceDark,
    onSurface = AlabasterInkDark,
    surfaceVariant = NeutralContainerHighDark,
    onSurfaceVariant = StoneMutedDark,
    surfaceContainerLowest = NeutralContainerLowestDark,
    surfaceContainerLow = NeutralContainerLowDark,
    surfaceContainer = NeutralContainerDark,
    surfaceContainerHigh = NeutralContainerHighDark,
    surfaceContainerHighest = NeutralContainerHighestDark,
    outline = NeutralOutlineDark,
    outlineVariant = NeutralOutlineVariantDark,
    error = ErrorDark,
    onError = Color(0xFF4E1B18),
    errorContainer = ErrorContainerDark,
    onErrorContainer = Color(0xFFF6E2E0),
)

val NossoShapes = Shapes(
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

@Composable
fun Nosso2027Theme(
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    content: @Composable () -> Unit,
) {
    val darkTheme = when (themeMode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    val colorScheme = if (darkTheme) DarkColors else LightColors
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window
            if (window != null) {
                val controller = WindowCompat.getInsetsController(window, view)
                controller.isAppearanceLightStatusBars = !darkTheme
                controller.isAppearanceLightNavigationBars = !darkTheme
            }
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        shapes = NossoShapes,
        content = content,
    )
}
