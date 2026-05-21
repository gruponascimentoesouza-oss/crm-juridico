import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

const statusOptions = [
  ['NOVO_LEAD', 'Novo Lead'],
  ['EM_ATENDIMENTO', 'Em Atendimento'],
  ['PROPOSTA_ENVIADA', 'Proposta Enviada'],
  ['FECHADO', 'Fechado'],
  ['PERDIDO', 'Perdido']
];

const contractOptions = [
  ['SEM_CONTRATO', 'Sem contrato'],
  ['CONTRATO_FECHADO', 'Contrato Fechado'],
  ['CONTRATO_ASSINADO', 'Contrato Assinado']
];

function brl(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function labelStatus(status) {
  return statusOptions.find(([v]) => v === status)?.[1] || status;
}

function labelContract(status) {
  return contractOptions.find(([v]) => v === status)?.[1] || status;
}

function badgeClass(status) {
  if (status === 'FECHADO' || status === 'CONTRATO_ASSINADO') return 'badge green';
  if (status === 'PROPOSTA_ENVIADA' || status === 'CONTRATO_FECHADO') return 'badge orange';
  if (status === 'PERDIDO') return 'badge red';
  if (status === 'FUNIL_GERAL') return 'badge blue';
  return 'badge';
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [page, setPage] = useState('dashboard');
  const [leads, setLeads] = useState([]);
  const [generalLeads, setGeneralLeads] = useState([]);
  const [visibleLeads, setVisibleLeads] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [users, setUsers] = useState([]);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
        ...(options.headers || {})
      }
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Erro na requisição.');
    }

    if (response.status === 204) return null;
    return response.json();
  }

  async function loadData() {
    if (!token) return;

    const [mine, general, allVisible, contractList] = await Promise.all([
      api('/leads?scope=mine'),
      api('/leads?scope=general'),
      api('/leads/all-visible'),
      api('/contracts')
    ]);

    setLeads(mine);
    setGeneralLeads(general);
    setVisibleLeads(allVisible);
    setContracts(contractList);

    if (user?.role === 'ADMIN') {
      const list = await api('/users');
      setUsers(list);
    }
  }

  useEffect(() => {
    loadData().catch(() => {});
  }, [token, page]);

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
  }

  const metrics = useMemo(() => {
    const signed = contracts.filter(c => c.contractStatus === 'CONTRATO_ASSINADO');
    const closed = contracts.filter(c => c.contractStatus === 'CONTRATO_FECHADO');
    return {
      mine: leads.length,
      general: generalLeads.length,
      proposals: visibleLeads.filter(l => l.status === 'PROPOSTA_ENVIADA').length,
      closed: closed.length,
      signed: signed.length,
      revenue: visibleLeads.filter(l => l.status !== 'PERDIDO').reduce((s, l) => s + Number(l.value || 0), 0)
    };
  }, [leads, generalLeads, visibleLeads, contracts]);

  const filteredLeads = leads.filter(l => {
    const text = `${l.name} ${l.phone} ${l.caseType} ${l.origin}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (!filter || l.status === filter);
  });

  if (!token || !user) {
    return <Login onLogin={(data) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    }} />;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">NS</div>
          <div>
            <strong>CRM Jurídico</strong>
            <span>{user.name} • {user.role === 'ADMIN' ? 'Admin' : 'Colaborador'}</span>
          </div>
        </div>

        <nav className="nav">
          <button className={page === 'dashboard' ? 'active' : ''} onClick={() => setPage('dashboard')}>Painel</button>
          <button className={page === 'leads' ? 'active' : ''} onClick={() => setPage('leads')}>Minha Carteira</button>
          <button className={page === 'esteira' ? 'active' : ''} onClick={() => setPage('esteira')}>Esteira 5 Dias</button>
          <button className={page === 'general' ? 'active' : ''} onClick={() => setPage('general')}>Funil Geral</button>
          <button className={page === 'contracts' ? 'active' : ''} onClick={() => setPage('contracts')}>Contratos</button>
          {user.role === 'ADMIN' && <button className={page === 'users' ? 'active' : ''} onClick={() => setPage('users')}>Colaboradores</button>}
        </nav>

        <button className="logout" onClick={logout}>Sair</button>
      </aside>

      <main className="main">
        <div className="top">
          <div>
            <h2>{title(page)}</h2>
            <p>Operação comercial, esteira e contratos do escritório.</p>
          </div>
          <div className="actions">
            <span className="user-pill">Logado: {user.name}</span>
            <button className="primary" onClick={() => setModal({})}>+ Novo Cliente</button>
          </div>
        </div>

        {page === 'dashboard' && <Dashboard metrics={metrics} recent={visibleLeads.slice(0, 5)} setPage={setPage} />}
        {page === 'leads' && (
          <LeadsPage
            leads={filteredLeads}
            search={search}
            setSearch={setSearch}
            filter={filter}
            setFilter={setFilter}
            onEdit={setModal}
            reload={loadData}
            api={api}
          />
        )}
        {page === 'esteira' && <PipelinePage leads={visibleLeads} />}
        {page === 'general' && <GeneralFunnel leads={generalLeads} onEdit={setModal} />}
        {page === 'contracts' && <ContractsPage contracts={contracts} api={api} reload={loadData} onEdit={setModal} />}
        {page === 'users' && user.role === 'ADMIN' && <UsersPage users={users} api={api} reload={loadData} />}

        {modal && <LeadModal lead={modal.id ? modal : null} api={api} close={() => setModal(null)} reload={loadData} />}
      </main>
    </div>
  );
}

function title(page) {
  return {
    dashboard: 'Painel Inicial',
    leads: 'Minha Carteira',
    esteira: 'Esteira 5 Dias',
    general: 'Funil Geral',
    contracts: 'Contratos',
    users: 'Colaboradores'
  }[page];
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@escritorio.com');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Erro ao entrar.');

      onLogin(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <div className="logo-box">NS</div>
        <h1>CRM Jurídico</h1>
        <p>Acesse sua carteira, esteira e contratos.</p>
        {error && <p className="badge red">{error}</p>}
        <label>E-mail</label>
        <input value={email} onChange={e => setEmail(e.target.value)} />
        <label>Senha</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
        <button className="primary full">Entrar</button>
        <p><small>Admin: admin@escritorio.com / 123456<br />Vendedor: vendedor@escritorio.com / 123456</small></p>
      </form>
    </div>
  );
}

function Dashboard({ metrics, recent, setPage }) {
  return (
    <>
      <div className="cards">
        <Card label="Meus Leads" value={metrics.mine} />
        <Card label="Funil Geral" value={metrics.general} />
        <Card label="Propostas Abertas" value={metrics.proposals} />
        <Card label="Contratos Fechados" value={metrics.closed} />
        <Card label="Contratos Assinados" value={metrics.signed} />
        <Card label="Receita Prevista" value={brl(metrics.revenue)} />
      </div>

      <div className="grid-2">
        <div className="panel">
          <h3>Últimos leads</h3>
          <div className="list">
            {recent.map(l => (
              <div className="item" key={l.id}>
                <div>
                  <strong>{l.name}</strong>
                  <small>{l.caseType} • {labelStatus(l.status)}</small>
                </div>
                <span className={badgeClass(l.pipeline)}>{l.pipeline === 'FUNIL_GERAL' ? 'Funil Geral' : 'Carteira'}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3>Atalhos</h3>
          <div className="actions">
            <button className="primary" onClick={() => setPage('leads')}>Minha Carteira</button>
            <button className="secondary" onClick={() => setPage('general')}>Funil Geral</button>
            <button className="secondary" onClick={() => setPage('contracts')}>Contratos</button>
          </div>
        </div>
      </div>
    </>
  );
}

function Card({ label, value }) {
  return <div className="card"><span>{label}</span><strong>{value}</strong></div>;
}

function LeadsPage({ leads, search, setSearch, filter, setFilter, onEdit, api, reload }) {
  async function remove(id) {
    if (!confirm('Excluir lead?')) return;
    await api(`/leads/${id}`, { method: 'DELETE' });
    reload();
  }

  return (
    <>
      <div className="toolbar">
        <input placeholder="Pesquisar por nome, telefone ou caso..." value={search} onChange={e => setSearch(e.target.value)} />
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="">Todos</option>
          {statusOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button className="secondary" onClick={reload}>Atualizar</button>
      </div>
      <LeadTable leads={leads} onEdit={onEdit} onDelete={remove} />
    </>
  );
}

function LeadTable({ leads, onEdit, onDelete }) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Telefone</th>
            <th>Caso</th>
            <th>Status</th>
            <th>Esteira</th>
            <th>Valor</th>
            <th>Contrato</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {leads.map(l => (
            <tr key={l.id}>
              <td><strong>{l.name}</strong><br /><small>{l.origin || '-'}</small></td>
              <td>{l.phone}</td>
              <td>{l.caseType}</td>
              <td><span className={badgeClass(l.status)}>{labelStatus(l.status)}</span></td>
              <td><span className={badgeClass(l.pipeline)}>{l.pipeline === 'FUNIL_GERAL' ? 'Funil Geral' : 'Carteira'}</span></td>
              <td>{brl(l.value)}</td>
              <td><span className={badgeClass(l.contractStatus)}>{labelContract(l.contractStatus)}</span></td>
              <td className="actions">
                <button className="secondary" onClick={() => onEdit(l)}>Editar</button>
                {onDelete && <button className="danger" onClick={() => onDelete(l.id)}>Excluir</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PipelinePage({ leads }) {
  const carteira = leads.filter(l => l.pipeline === 'CARTEIRA');
  const geral = leads.filter(l => l.pipeline === 'FUNIL_GERAL');

  return (
    <div className="grid-2">
      <div className="panel">
        <h3>Dentro da carteira</h3>
        <div className="list">
          {carteira.map(l => (
            <div className="item" key={l.id}>
              <div>
                <strong>{l.name}</strong>
                <small>Criado por {l.createdBy?.name || '-'} • prazo até {new Date(l.deadlineAt).toLocaleDateString('pt-BR')}</small>
              </div>
              <span className="badge blue">Carteira</span>
            </div>
          ))}
        </div>
      </div>
      <div className="panel">
        <h3>Funil Geral</h3>
        <div className="list">
          {geral.map(l => (
            <div className="item" key={l.id}>
              <div>
                <strong>{l.name}</strong>
                <small>Venceu em {new Date(l.deadlineAt).toLocaleDateString('pt-BR')}</small>
              </div>
              <span className="badge orange">Geral</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GeneralFunnel({ leads, onEdit }) {
  const columns = statusOptions.map(([status, label]) => ({
    status,
    label,
    items: leads.filter(l => l.status === status)
  }));

  return (
    <div className="kanban">
      {columns.map(col => (
        <div className="column" key={col.status}>
          <h3>{col.label}</h3>
          {col.items.map(l => (
            <div className="kanban-card" key={l.id}>
              <strong>{l.name}</strong>
              <small>{l.caseType}</small><br />
              <small>{brl(l.value)} • {l.owner?.name || '-'}</small><br />
              <button className="secondary" onClick={() => onEdit(l)}>Editar</button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function ContractsPage({ contracts, api, reload, onEdit }) {
  const closed = contracts.filter(c => c.contractStatus === 'CONTRATO_FECHADO');
  const signed = contracts.filter(c => c.contractStatus === 'CONTRATO_ASSINADO');

  async function sign(id) {
    await api(`/contracts/${id}/sign`, { method: 'PATCH' });
    reload();
  }

  return (
    <div className="grid-2">
      <div className="panel">
        <h3>Contratos Fechados</h3>
        <div className="list">
          {closed.map(c => (
            <div className="item" key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <small>{c.caseType} • {brl(c.value)} • {c.payment || '-'}</small>
                <div className="actions">
                  <button className="primary" onClick={() => sign(c.id)}>Marcar como Assinado</button>
                  <button className="secondary" onClick={() => onEdit(c)}>Editar</button>
                </div>
              </div>
              <span className="badge orange">Fechado</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3>Contratos Assinados</h3>
        <div className="list">
          {signed.map(c => (
            <div className="item" key={c.id}>
              <div>
                <strong>{c.name}</strong>
                <small>{c.caseType} • {brl(c.value)} • assinado em {c.contractSignedAt ? new Date(c.contractSignedAt).toLocaleDateString('pt-BR') : '-'}</small>
              </div>
              <span className="badge green">Assinado</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UsersPage({ users, api, reload }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'COLABORADOR' });

  async function submit(e) {
    e.preventDefault();
    await api('/users', { method: 'POST', body: JSON.stringify(form) });
    setForm({ name: '', email: '', password: '', role: 'COLABORADOR' });
    reload();
  }

  return (
    <div className="grid-2">
      <form className="panel" onSubmit={submit}>
        <h3>Cadastrar colaborador</h3>
        <div className="form-grid">
          <label>Nome<input value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></label>
          <label>E-mail<input value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></label>
          <label>Senha<input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} /></label>
          <label>Perfil
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
              <option value="COLABORADOR">Colaborador</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </label>
        </div>
        <br />
        <button className="primary">Criar acesso</button>
      </form>
      <div className="panel">
        <h3>Usuários</h3>
        <div className="list">
          {users.map(u => (
            <div className="item" key={u.id}>
              <div><strong>{u.name}</strong><small>{u.email}</small></div>
              <span className="badge">{u.role}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function LeadModal({ lead, api, close, reload }) {
  const [form, setForm] = useState({
    name: lead?.name || '',
    phone: lead?.phone || '',
    document: lead?.document || '',
    origin: lead?.origin || 'WhatsApp',
    city: lead?.city || '',
    caseType: lead?.caseType || 'Busca e Apreensão',
    status: lead?.status || 'NOVO_LEAD',
    value: lead?.value || '',
    payment: lead?.payment || '',
    contractStatus: lead?.contractStatus || 'SEM_CONTRATO',
    notes: lead?.notes || ''
  });

  async function submit(e) {
    e.preventDefault();
    if (lead?.id) {
      await api(`/leads/${lead.id}`, { method: 'PUT', body: JSON.stringify(form) });
    } else {
      await api('/leads', { method: 'POST', body: JSON.stringify(form) });
    }
    await reload();
    close();
  }

  return (
    <div className="modal-bg">
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <h3>{lead?.id ? 'Editar Cliente' : 'Novo Cliente'}</h3>
          <button type="button" className="secondary" onClick={close}>×</button>
        </div>

        <div className="form-grid">
          <label>Nome<input value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></label>
          <label>Telefone<input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></label>
          <label>CPF/CNPJ<input value={form.document || ''} onChange={e => setForm({...form, document: e.target.value})} /></label>
          <label>Origem<input value={form.origin || ''} onChange={e => setForm({...form, origin: e.target.value})} /></label>
          <label>Cidade<input value={form.city || ''} onChange={e => setForm({...form, city: e.target.value})} /></label>
          <label>Tipo de caso<input value={form.caseType} onChange={e => setForm({...form, caseType: e.target.value})} /></label>
          <label>Status
            <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
              {statusOptions.map(([v, l]) => <option value={v} key={v}>{l}</option>)}
            </select>
          </label>
          <label>Valor<input type="number" value={form.value || ''} onChange={e => setForm({...form, value: e.target.value})} /></label>
          <label>Pagamento<input value={form.payment || ''} onChange={e => setForm({...form, payment: e.target.value})} /></label>
          <label>Status do contrato
            <select value={form.contractStatus} onChange={e => setForm({...form, contractStatus: e.target.value})}>
              {contractOptions.map(([v, l]) => <option value={v} key={v}>{l}</option>)}
            </select>
          </label>
        </div>

        <label>Observações</label>
        <textarea value={form.notes || ''} onChange={e => setForm({...form, notes: e.target.value})} />

        <br /><br />
        <div className="actions">
          <button className="secondary" type="button" onClick={close}>Cancelar</button>
          <button className="primary">Salvar</button>
        </div>
      </form>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
