package com.example.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.ui.theme.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

// Preserves the existing DataStore file name and key so no user data or preferences are lost.
private val Context.settingsDataStore by preferencesDataStore(name = "lume_preferences")

class ThemePreferences(private val context: Context) {
    private val themeKey = stringPreferencesKey("theme_mode")

    // Always emits ThemeMode.DARK (Monochrome Dark is mandatory and permanent).
    val themeMode: Flow<ThemeMode> = context.settingsDataStore.data.map { ThemeMode.DARK }

    /**
     * Converts any legacy SYSTEM/LIGHT preference to DARK without touching any other stored data.
     */
    suspend fun migrateLegacyThemePreference() {
        context.settingsDataStore.edit { prefs ->
            if (prefs[themeKey] != ThemeMode.DARK.name) {
                prefs[themeKey] = ThemeMode.DARK.name
            }
        }
    }

    suspend fun setThemeMode(@Suppress("UNUSED_PARAMETER") mode: ThemeMode) {
        context.settingsDataStore.edit { prefs ->
            prefs[themeKey] = ThemeMode.DARK.name
        }
    }
}
