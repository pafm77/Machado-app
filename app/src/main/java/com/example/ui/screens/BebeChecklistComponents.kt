package com.example.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.rounded.Backpack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import com.example.data.BabyBagCategory
import com.example.data.BabyChecklistItem
import com.example.data.BabyProfile
import com.example.ui.components.EditorialCard
import com.example.ui.components.PillBadge

@Composable
internal fun BabyProfileCard(
    profile: BabyProfile?,
    onEdit: () -> Unit,
) {
    EditorialCard {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Ficha prática", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = "Anotações rápidas introduzidas por vocês",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                IconButton(
                    onClick = onEdit,
                    modifier = Modifier.testTag("baby_profile_edit_button"),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Edit,
                        contentDescription = "Editar ficha prática",
                        tint = MaterialTheme.colorScheme.primary,
                    )
                }
            }

            val hasData = profile != null && (
                profile.clothingSize.isNotBlank() ||
                    profile.diaperSize.isNotBlank() ||
                    profile.introducedFoods.isNotBlank() ||
                    profile.allergiesNotes.isNotBlank()
                )

            if (!hasData) {
                Text(
                    text = "Regista aqui o tamanho atual de roupa, fraldas, alimentos já introduzidos e alergias ou notas úteis para consultas e creche.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                OutlinedButton(
                    onClick = onEdit,
                    shape = RoundedCornerShape(24.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .testTag("baby_profile_fill_button"),
                ) {
                    Text("Preencher ficha prática")
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier.weight(1f),
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(
                                text = "Roupa",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Text(
                                text = profile?.clothingSize?.ifBlank { "—" } ?: "—",
                                style = MaterialTheme.typography.titleSmall,
                            )
                        }
                    }
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.surfaceContainerLow,
                        modifier = Modifier.weight(1f),
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text(
                                text = "Fraldas",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Text(
                                text = profile?.diaperSize?.ifBlank { "—" } ?: "—",
                                style = MaterialTheme.typography.titleSmall,
                            )
                        }
                    }
                }
                if (!profile?.introducedFoods.isNullOrBlank()) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "Alimentos já introduzidos",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = profile!!.introducedFoods,
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
                if (!profile?.allergiesNotes.isNullOrBlank()) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "Alergias e notas importantes",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = profile!!.allergiesNotes,
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
            }
        }
    }
}

@Composable
internal fun BabyChecklistQuickAddCard(
    onAdd: (title: String, category: BabyBagCategory) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var category by remember { mutableStateOf(BabyBagCategory.PASSEIO) }

    EditorialCard {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Backpack,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp),
                )
                Text("Adicionar item à mala", style = MaterialTheme.typography.titleSmall)
            }
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Item (ex.: Fraldas, muda de roupa, soro)") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("baby_checklist_title_input"),
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                BabyBagCategory.entries.forEach { cat ->
                    FilterChip(
                        selected = category == cat,
                        onClick = { category = cat },
                        label = { Text(cat.label) },
                    )
                }
            }
            Button(
                onClick = {
                    onAdd(title, category)
                    title = ""
                },
                enabled = title.isNotBlank(),
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .testTag("baby_checklist_add_button"),
            ) {
                Text("Adicionar à checklist")
            }
        }
    }
}

@Composable
internal fun BabyChecklistRow(
    item: BabyChecklistItem,
    onToggle: () -> Unit,
    onDelete: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(18.dp),
        color = if (item.packed) MaterialTheme.colorScheme.surfaceContainerLow
        else MaterialTheme.colorScheme.surfaceContainerLowest,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = 4.dp, vertical = 4.dp),
        ) {
            IconButton(onClick = onToggle) {
                Icon(
                    imageVector = if (item.packed) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                    contentDescription = if (item.packed) "Na mala" else "Marcar na mala",
                    tint = if (item.packed) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.primary,
                )
            }
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = item.title,
                    style = MaterialTheme.typography.bodyLarge,
                    textDecoration = if (item.packed) TextDecoration.LineThrough else TextDecoration.None,
                    color = if (item.packed) MaterialTheme.colorScheme.onSurfaceVariant
                    else MaterialTheme.colorScheme.onBackground,
                )
                PillBadge(text = item.bagCategory.label)
            }
            IconButton(onClick = onDelete) {
                Icon(
                    imageVector = Icons.Outlined.Delete,
                    contentDescription = "Apagar item",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(18.dp),
                )
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun BabyProfileSheet(
    initial: BabyProfile?,
    onDismiss: () -> Unit,
    onSave: (clothingSize: String, diaperSize: String, introducedFoods: String, allergiesNotes: String) -> Unit,
) {
    var clothingSize by remember(initial) { mutableStateOf(initial?.clothingSize.orEmpty()) }
    var diaperSize by remember(initial) { mutableStateOf(initial?.diaperSize.orEmpty()) }
    var introducedFoods by remember(initial) { mutableStateOf(initial?.introducedFoods.orEmpty()) }
    var allergiesNotes by remember(initial) { mutableStateOf(initial?.allergiesNotes.orEmpty()) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Ficha prática da bebé", style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "Registo pessoal dos pais — a app não gera recomendações médicas nem alimentares.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            OutlinedTextField(
                value = clothingSize,
                onValueChange = { clothingSize = it },
                label = { Text("Tamanho de roupa atual") },
                placeholder = { Text("Ex.: 3-6 meses / 68 cm") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("baby_profile_clothing_input"),
            )
            OutlinedTextField(
                value = diaperSize,
                onValueChange = { diaperSize = it },
                label = { Text("Tamanho de fraldas") },
                placeholder = { Text("Ex.: Tamanho 2") },
                singleLine = true,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = introducedFoods,
                onValueChange = { introducedFoods = it },
                label = { Text("Alimentos já introduzidos (opcional)") },
                minLines = 2,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = allergiesNotes,
                onValueChange = { allergiesNotes = it },
                label = { Text("Alergias ou notas úteis (opcional)") },
                minLines = 2,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(modifier = Modifier.height(4.dp))
            Button(
                onClick = { onSave(clothingSize, diaperSize, introducedFoods, allergiesNotes) },
                shape = RoundedCornerShape(28.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(54.dp)
                    .testTag("baby_profile_save_button"),
            ) {
                Text("Guardar ficha prática")
            }
        }
    }
}
