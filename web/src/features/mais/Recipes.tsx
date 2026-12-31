import { useState, type FormEvent } from 'react';
import { CalendarPlus, ShoppingCart } from 'lucide-react';
import { recipeFields } from '../../data/fields';
import { createMany, upsert } from '../../data/repo';
import { defaults, type Item } from '../../data/schema';
import { useCollection, useFamily } from '../../data/store';
import { Field } from '../../ui/forms';
import { Button, Dialog, IconButton, Tabs } from '../../ui/kit';
import { useFeedback } from '../../ui/feedback';
import { meta, RecordSection } from '../../ui/records';
import { WEEK } from './week';

export function Recipes() {
  const { ctx } = useFamily();
  const { run, fail } = useFeedback();
  const [filter, setFilter] = useState<'todas' | 'congelar'>('todas');
  const [scheduling, setScheduling] = useState<Item<'family_recipes'> | null>(null);

  const toShopping = (recipe: Item<'family_recipes'>) => {
    if (!recipe.ingredients.length) return fail(new Error('Esta receita não tem ingredientes.'));
    run(
      createMany(ctx, 'shopping', recipe.ingredients.map((name) => ({ ...defaults.shopping, name }))),
      `${recipe.ingredients.length} ingrediente(s) enviados para as compras.`,
    );
  };

  return (
    <>
      <Tabs label="Filtro de receitas" value={filter} onChange={setFilter} options={[['todas', 'Todas'], ['congelar', 'Dá para congelar']]} />
      <RecordSection
        title="Receitas" name="family_recipes" noun="receita" fields={recipeFields} empty="Sem receitas."
        filter={(r) => filter === 'todas' || r.freezable}
        sort={(a, b) => a.title.localeCompare(b.title, 'pt')}
        render={(r) => ({ title: r.title, meta: meta(`${r.ingredients.length} ingrediente(s)`, r.freezable && 'Dá para congelar', r.notes) })}
        extra={(r) => (
          <>
            <IconButton label={`Enviar ingredientes para Compras: ${r.title}`} onClick={() => toShopping(r)}><ShoppingCart aria-hidden size={20} /></IconButton>
            <IconButton label={`Agendar na Ementa: ${r.title}`} onClick={() => setScheduling(r)}><CalendarPlus aria-hidden size={20} /></IconButton>
          </>
        )}
      />
      {scheduling && <Schedule recipe={scheduling} onClose={() => setScheduling(null)} />}
    </>
  );
}

function Schedule({ recipe, onClose }: { recipe: Item<'family_recipes'>; onClose: () => void }) {
  const meals = useCollection('meals');
  const { ctx } = useFamily();
  const { run } = useFeedback();
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState<'lunch' | 'dinner'>('dinner');
  const existing = meals.items.find((m) => m.id === WEEK[day][0]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const data = { ...(existing ?? defaults.meals), dayIndex: day, [slot]: recipe.title };
    run(upsert(ctx, 'meals', WEEK[day][0], data, Boolean(existing)), 'Agendado na ementa.');
    onClose();
  };

  return (
    <Dialog title={`Agendar “${recipe.title}”`} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Dia">{(id) => <select id={id} value={day} onChange={(e) => setDay(Number(e.target.value))}>{WEEK.map(([key, label], i) => <option key={key} value={i}>{label}</option>)}</select>}</Field>
        <Field label="Refeição">{(id) => <select id={id} value={slot} onChange={(e) => setSlot(e.target.value as 'lunch' | 'dinner')}><option value="lunch">Almoço</option><option value="dinner">Jantar</option></select>}</Field>
        {existing?.[slot] && <p className="muted">Substitui: {existing[slot]}</p>}
        <div className="actions">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={meals.loading}>Agendar</Button>
        </div>
      </form>
    </Dialog>
  );
}
