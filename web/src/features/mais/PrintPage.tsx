import { Link } from 'react-router';
import { useFamily } from '../../data/store';
import { formatDate, todayIso } from '../../lib/dates';
import { Button, Loaded } from '../../ui/kit';
import { buildReport, describeRow } from './report';
import { useAllData } from './useAllData';

export default function PrintPage() {
  const { family, ownerLabel } = useFamily();
  const { data, snapshots, ready } = useAllData();
  return (
    <main className="report">
      <div className="no-print row-actions">
        <Link className="btn btn-secondary" to="/mais/definicoes">Voltar</Link>
        <Button disabled={!ready} onClick={() => window.print()}>Guardar em PDF / Imprimir</Button>
      </div>
      <p className="no-print muted">Na janela de impressão, escolhe “Guardar como PDF” e ativa “Gráficos de fundo”.</p>
      <h1>Retrospetiva 2027</h1>
      <p className="muted">{family.name} · gerada a {formatDate(todayIso())}</p>
      <Loaded of={snapshots}>
        {buildReport(data, ownerLabel).filter((s) => s.title !== 'Compras' && s.title !== 'Sugestões da família').map((s) => (
          <section key={s.title}>
            <h2>{s.title}</h2>
            <ul>
              {s.rows.map((r, i) => <li key={i}><strong>{r.title}</strong> <span className="muted">{describeRow(r)}</span></li>)}
            </ul>
          </section>
        ))}
      </Loaded>
    </main>
  );
}
