import React, { useState, useEffect, useCallback } from "react";
import {
  Package, Users, Wallet, Plus, X, Phone, MessageCircle,
  MapPin, Calendar, TrendingUp, TrendingDown, ChevronRight, Trash2,
  CheckCircle2, Ship, LogOut, Loader2
} from "lucide-react";
import { supabase } from "./supabaseClient";
import Auth from "./Auth";

const STATUS_FLOW = ["Закуплен", "В пути", "Переоборудование", "Готов", "Доставлен", "Продан"];
const STATUS_COLORS = {
  "Закуплен": "#8A9199",
  "В пути": "#C1440E",
  "Переоборудование": "#B08B2E",
  "Готов": "#4A7C59",
  "Доставлен": "#3E7CB1",
  "Продан": "#4A7C59",
};

// ---------- Generic Supabase-backed table hook ----------
function useTable(table, orderBy = "created_at") {
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const { data, error } = await supabase.from(table).select("*").order(orderBy, { ascending: false });
    if (!error && data) setRows(data);
    setLoaded(true);
  }, [table, orderBy]);

  useEffect(() => { refresh(); }, [refresh]);

  const insert = useCallback(async (row) => {
    const { data, error } = await supabase.from(table).insert(row).select();
    if (!error && data) setRows((prev) => [...data, ...prev]);
    return { data, error };
  }, [table]);

  const update = useCallback(async (id, patch) => {
    const { data, error } = await supabase.from(table).update(patch).eq("id", id).select();
    if (!error && data) setRows((prev) => prev.map((r) => (r.id === id ? data[0] : r)));
    return { data, error };
  }, [table]);

  const remove = useCallback(async (id) => {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (!error) setRows((prev) => prev.filter((r) => r.id !== id));
    return { error };
  }, [table]);

  return { rows, loaded, insert, update, remove, refresh };
}

function Tag({ children, color }) {
  return <span className="tag" style={{ borderColor: color, color }}>{children}</span>;
}

function EmptyState({ icon: Icon, title, hint }) {
  return (
    <div className="empty">
      <Icon size={28} strokeWidth={1.3} />
      <p className="empty-title">{title}</p>
      <p className="empty-hint">{hint}</p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ---------- SHIPMENTS ----------
function ShipmentsTab({ shipments, suppliers }) {
  const [open, setOpen] = useState(false);
  const blank = () => ({ name: "", supplier_id: "", from_location: "", size: "20 фут", status: "Закуплен", price: "", eta: "", notes: "" });
  const [form, setForm] = useState(blank());

  async function addShipment() {
    if (!form.name.trim()) return;
    const payload = { ...form, price: form.price ? Number(form.price) : null, supplier_id: form.supplier_id || null, eta: form.eta || null, history: [{ status: "Закуплен", date: new Date().toISOString().slice(0, 10) }] };
    await shipments.insert(payload);
    setForm(blank());
    setOpen(false);
  }

  async function advance(s) {
    const idx = STATUS_FLOW.indexOf(s.status);
    if (idx < 0 || idx >= STATUS_FLOW.length - 1) return;
    const next = STATUS_FLOW[idx + 1];
    const history = [...(s.history || []), { status: next, date: new Date().toISOString().slice(0, 10) }];
    await shipments.update(s.id, { status: next, history });
  }

  return (
    <div className="tab-content">
      <div className="tab-header">
        <div><h2>Грузы</h2><p className="tab-sub">{shipments.rows.length} контейнер(ов) в работе</p></div>
        <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Добавить груз</button>
      </div>

      {shipments.rows.length === 0 ? (
        <EmptyState icon={Ship} title="Пока нет грузов" hint="Добавь первый контейнер, чтобы отслеживать его путь от закупки до продажи." />
      ) : (
        <div className="grid">
          {shipments.rows.map((s) => (
            <div className="card manifest" key={s.id}>
              <div className="manifest-tag" style={{ background: STATUS_COLORS[s.status] }}>{s.status}</div>
              <div className="manifest-head">
                <h4>{s.name}</h4>
                <button className="icon-btn muted" onClick={() => shipments.remove(s.id)}><Trash2 size={14} /></button>
              </div>
              <div className="manifest-meta">
                <span><Package size={13} /> {s.size}</span>
                {s.from_location && <span><MapPin size={13} /> {s.from_location}</span>}
                {s.eta && <span><Calendar size={13} /> {s.eta}</span>}
              </div>
              {s.price && <div className="manifest-price">{Number(s.price).toLocaleString("ru-RU")} ₽</div>}
              <div className="progress-track">
                {STATUS_FLOW.map((st, i) => {
                  const done = i <= STATUS_FLOW.indexOf(s.status);
                  return (
                    <div key={st} className={`progress-step ${done ? "done" : ""}`}>
                      <div className="progress-dot" /><span>{st}</span>
                    </div>
                  );
                })}
              </div>
              {s.notes && <p className="manifest-notes">{s.notes}</p>}
              {s.status !== "Продан" && (
                <button className="btn-ghost small" onClick={() => advance(s)}>
                  Далее: {STATUS_FLOW[STATUS_FLOW.indexOf(s.status) + 1]} <ChevronRight size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {open && (
        <Modal title="Новый груз" onClose={() => setOpen(false)}>
          <Field label="Название / объект"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Дачный дом, Иванов" /></Field>
          <Field label="Поставщик">
            <select value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
              <option value="">— выбрать —</option>
              {suppliers.rows.map((sp) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
            </select>
          </Field>
          <div className="field-row">
            <Field label="Размер">
              <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
                <option>20 фут</option><option>40 фут</option>
              </select>
            </Field>
            <Field label="Откуда"><input value={form.from_location} onChange={(e) => setForm({ ...form, from_location: e.target.value })} placeholder="Владивосток" /></Field>
          </div>
          <div className="field-row">
            <Field label="Цена, ₽"><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="500000" /></Field>
            <Field label="Срок (ETA)"><input type="date" value={form.eta} onChange={(e) => setForm({ ...form, eta: e.target.value })} /></Field>
          </div>
          <Field label="Заметки"><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Клиент, детали переоборудования..." /></Field>
          <button className="btn-primary full" onClick={addShipment}>Добавить</button>
        </Modal>
      )}
    </div>
  );
}

// ---------- SUPPLIERS ----------
function SuppliersTab({ suppliers }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("Все");
  const TYPES = ["Все", "Поставщик контейнеров", "Подрядчик (переоборудование)", "Логист/перевозчик", "Другое"];
  const blank = () => ({ name: "", type: "Поставщик контейнеров", phone: "", messenger: "", region: "", notes: "" });
  const [form, setForm] = useState(blank());

  async function add() {
    if (!form.name.trim()) return;
    await suppliers.insert({ ...form });
    setForm(blank());
    setOpen(false);
  }

  const filtered = filter === "Все" ? suppliers.rows : suppliers.rows.filter((s) => s.type === filter);

  return (
    <div className="tab-content">
      <div className="tab-header">
        <div><h2>Поставщики и подрядчики</h2><p className="tab-sub">{suppliers.rows.length} контактов</p></div>
        <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Добавить</button>
      </div>
      <div className="chip-row">
        {TYPES.map((t) => <button key={t} className={`chip ${filter === t ? "active" : ""}`} onClick={() => setFilter(t)}>{t}</button>)}
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="Список пуст" hint="Добавь поставщиков контейнеров, подрядчиков по переоборудованию и логистов." />
      ) : (
        <div className="grid">
          {filtered.map((s) => (
            <div className="card" key={s.id}>
              <div className="card-row-top">
                <div><h4>{s.name}</h4><Tag color="#8A9199">{s.type}</Tag></div>
                <button className="icon-btn muted" onClick={() => suppliers.remove(s.id)}><Trash2 size={14} /></button>
              </div>
              {s.region && <p className="muted-line"><MapPin size={13} /> {s.region}</p>}
              <div className="contact-actions">
                {s.phone && <a href={`tel:${s.phone}`} className="contact-btn"><Phone size={14} /> {s.phone}</a>}
                {s.messenger && <a href={s.messenger.startsWith("http") ? s.messenger : `https://t.me/${s.messenger.replace("@", "")}`} target="_blank" rel="noreferrer" className="contact-btn"><MessageCircle size={14} /> {s.messenger}</a>}
              </div>
              {s.notes && <p className="manifest-notes">{s.notes}</p>}
            </div>
          ))}
        </div>
      )}
      {open && (
        <Modal title="Новый контакт" onClose={() => setOpen(false)}>
          <Field label="Название / имя"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ООО Терминал-ДВ" /></Field>
          <Field label="Тип">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.slice(1).map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <div className="field-row">
            <Field label="Телефон"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+7 900 000-00-00" /></Field>
            <Field label="Telegram / WhatsApp"><input value={form.messenger} onChange={(e) => setForm({ ...form, messenger: e.target.value })} placeholder="@username" /></Field>
          </div>
          <Field label="Регион"><input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="Владивосток" /></Field>
          <Field label="Заметки"><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Условия, цены, надёжность..." /></Field>
          <button className="btn-primary full" onClick={add}>Добавить</button>
        </Modal>
      )}
    </div>
  );
}

// ---------- DEALS ----------
function DealsTab({ deals }) {
  const [open, setOpen] = useState(false);
  const STAGES = ["Лид", "Переговоры", "Договор", "Оплата", "Закрыта", "Отказ"];
  const blank = () => ({ client: "", type: "Дачный дом", stage: "Лид", price: "", cost: "", phone: "", notes: "" });
  const [form, setForm] = useState(blank());

  async function add() {
    if (!form.client.trim()) return;
    await deals.insert({ ...form, price: form.price ? Number(form.price) : null, cost: form.cost ? Number(form.cost) : null });
    setForm(blank());
    setOpen(false);
  }

  return (
    <div className="tab-content">
      <div className="tab-header">
        <div><h2>Сделки</h2><p className="tab-sub">{deals.rows.length} клиент(ов)</p></div>
        <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Новая сделка</button>
      </div>
      {deals.rows.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="Сделок пока нет" hint="Заведи первую сделку, чтобы вести клиента от заявки до продажи." />
      ) : (
        <div className="grid">
          {deals.rows.map((d) => (
            <div className="card" key={d.id}>
              <div className="card-row-top">
                <div><h4>{d.client}</h4><Tag color="#8A9199">{d.type}</Tag></div>
                <button className="icon-btn muted" onClick={() => deals.remove(d.id)}><Trash2 size={14} /></button>
              </div>
              {(d.price || d.cost) && (
                <div className="manifest-meta">
                  {d.price && <span>Цена: {Number(d.price).toLocaleString("ru-RU")} ₽</span>}
                  {d.cost && <span>Себестоимость: {Number(d.cost).toLocaleString("ru-RU")} ₽</span>}
                </div>
              )}
              {d.phone && <a href={`tel:${d.phone}`} className="contact-btn"><Phone size={14} /> {d.phone}</a>}
              {d.notes && <p className="manifest-notes">{d.notes}</p>}
              <div className="stage-select">
                {STAGES.map((st) => (
                  <button key={st} className={`chip small ${d.stage === st ? "active" : ""}`} onClick={() => deals.update(d.id, { stage: st })}>{st}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {open && (
        <Modal title="Новая сделка" onClose={() => setOpen(false)}>
          <Field label="Клиент"><input value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} placeholder="Иван, +7..." /></Field>
          <Field label="Тип объекта">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option>Дачный дом</option><option>Стройбытовка</option><option>Кафе/киоск</option><option>Склад</option><option>Офис</option><option>Баня</option><option>Простая перепродажа</option>
            </select>
          </Field>
          <div className="field-row">
            <Field label="Цена продажи, ₽"><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="500000" /></Field>
            <Field label="Себестоимость, ₽"><input type="number" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="350000" /></Field>
          </div>
          <Field label="Телефон клиента"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+7 900 000-00-00" /></Field>
          <Field label="Заметки"><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Пожелания, адрес объекта..." /></Field>
          <button className="btn-primary full" onClick={add}>Создать сделку</button>
        </Modal>
      )}
    </div>
  );
}

// ---------- FINANCE ----------
function FinanceTab({ deals, shipments, expenses }) {
  const [open, setOpen] = useState(false);
  const blank = () => ({ name: "", amount: "", date: new Date().toISOString().slice(0, 10), category: "Постоянные" });
  const [form, setForm] = useState(blank());

  const closedDeals = deals.rows.filter((d) => d.stage === "Закрыта");
  const revenue = closedDeals.reduce((sum, d) => sum + (Number(d.price) || 0), 0);
  const cost = closedDeals.reduce((sum, d) => sum + (Number(d.cost) || 0), 0);
  const expenseTotal = expenses.rows.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const profit = revenue - cost - expenseTotal;
  const inTransitValue = shipments.rows.filter((s) => s.status !== "Продан").reduce((sum, s) => sum + (Number(s.price) || 0), 0);

  async function add() {
    if (!form.name.trim() || !form.amount) return;
    await expenses.insert({ ...form, amount: Number(form.amount) });
    setForm(blank());
    setOpen(false);
  }

  return (
    <div className="tab-content">
      <div className="tab-header">
        <div><h2>Финансы</h2><p className="tab-sub">Сводка по закрытым сделкам и расходам</p></div>
        <button className="btn-primary" onClick={() => setOpen(true)}><Plus size={16} /> Расход</button>
      </div>
      <div className="stat-grid">
        <div className="stat-card"><span className="stat-label"><TrendingUp size={14} /> Выручка</span><span className="stat-value">{revenue.toLocaleString("ru-RU")} ₽</span></div>
        <div className="stat-card"><span className="stat-label"><TrendingDown size={14} /> Себестоимость</span><span className="stat-value">{cost.toLocaleString("ru-RU")} ₽</span></div>
        <div className="stat-card"><span className="stat-label"><Wallet size={14} /> Расходы</span><span className="stat-value">{expenseTotal.toLocaleString("ru-RU")} ₽</span></div>
        <div className="stat-card highlight"><span className="stat-label">Чистая прибыль</span><span className="stat-value" style={{ color: profit >= 0 ? "#4A7C59" : "#C1440E" }}>{profit.toLocaleString("ru-RU")} ₽</span></div>
        <div className="stat-card"><span className="stat-label"><Package size={14} /> В работе (стоимость)</span><span className="stat-value">{inTransitValue.toLocaleString("ru-RU")} ₽</span></div>
        <div className="stat-card"><span className="stat-label"><CheckCircle2 size={14} /> Закрыто сделок</span><span className="stat-value">{closedDeals.length}</span></div>
      </div>
      <h3 className="section-label">Постоянные и разовые расходы</h3>
      {expenses.rows.length === 0 ? (
        <EmptyState icon={Wallet} title="Расходов пока нет" hint="Добавь рекламу, аренду счёта, доставку — всё, что не входит в себестоимость сделки." />
      ) : (
        <div className="expense-list">
          {expenses.rows.map((e) => (
            <div className="expense-row" key={e.id}>
              <div><strong>{e.name}</strong><span className="muted-line">{e.category} · {e.date}</span></div>
              <div className="expense-right"><span>{Number(e.amount).toLocaleString("ru-RU")} ₽</span><button className="icon-btn muted" onClick={() => expenses.remove(e.id)}><Trash2 size={14} /></button></div>
            </div>
          ))}
        </div>
      )}
      {open && (
        <Modal title="Новый расход" onClose={() => setOpen(false)}>
          <Field label="Название"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Реклама Авито" /></Field>
          <div className="field-row">
            <Field label="Сумма, ₽"><input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="7500" /></Field>
            <Field label="Дата"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          </div>
          <Field label="Категория">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>Постоянные</option><option>Маркетинг</option><option>Логистика</option><option>Прочее</option>
            </select>
          </Field>
          <button className="btn-primary full" onClick={add}>Добавить</button>
        </Modal>
      )}
    </div>
  );
}

function Dashboard({ session }) {
  const [tab, setTab] = useState("deals");
  const deals = useTable("deals");
  const suppliers = useTable("suppliers");
  const shipments = useTable("shipments");
  const expenses = useTable("expenses");

  const allLoaded = deals.loaded && suppliers.loaded && shipments.loaded && expenses.loaded;

  const TABS = [
    { id: "deals", label: "Сделки", icon: CheckCircle2 },
    { id: "shipments", label: "Грузы", icon: Ship },
    { id: "suppliers", label: "Поставщики", icon: Users },
    { id: "finance", label: "Финансы", icon: Wallet },
  ];

  return (
    <div className="app-root">
      <style>{CSS}</style>
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div><h1>MARCO</h1><p>Контейнеры и логистика · панель управления</p></div>
        </div>
        <button className="icon-btn logout" onClick={() => supabase.auth.signOut()} title={session.user.email}>
          <LogOut size={18} />
        </button>
      </header>

      <nav className="tab-bar">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} className={`tab-btn ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
              <Icon size={16} /><span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      <main className="app-main">
        {!allLoaded ? (
          <div className="loading"><Loader2 size={20} className="spin" /> Загрузка данных…</div>
        ) : (
          <>
            {tab === "deals" && <DealsTab deals={deals} />}
            {tab === "shipments" && <ShipmentsTab shipments={shipments} suppliers={suppliers} />}
            {tab === "suppliers" && <SuppliersTab suppliers={suppliers} />}
            {tab === "finance" && <FinanceTab deals={deals} shipments={shipments} expenses={expenses} />}
          </>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSession(session));
    return () => listener.subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return (
      <div style={{ minHeight: "100vh", background: "#1C1F22", display: "flex", alignItems: "center", justifyContent: "center", color: "#8A9199", fontFamily: "monospace" }}>
        Загрузка…
      </div>
    );
  }

  return session ? <Dashboard session={session} /> : <Auth />;
}

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');
* { box-sizing: border-box; }
body { margin: 0; }
.app-root { min-height: 100vh; background: #1C1F22; background-image: repeating-linear-gradient(135deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 14px); color: #E8E6E1; font-family: 'Inter', sans-serif; padding-bottom: 40px; }
.app-header { padding: 24px 20px 16px; border-bottom: 1px solid rgba(232,230,225,0.1); display: flex; justify-content: space-between; align-items: center; }
.brand { display: flex; align-items: center; gap: 12px; }
.brand-mark { width: 42px; height: 42px; background: #C1440E; color: #1C1F22; font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: 15px; display: flex; align-items: center; justify-content: center; border-radius: 4px; flex-shrink: 0; }
.brand h1 { font-size: 18px; margin: 0; font-weight: 700; letter-spacing: -0.01em; }
.brand p { font-size: 12px; margin: 2px 0 0; color: #8A9199; font-family: 'JetBrains Mono', monospace; }
.icon-btn.logout { color: #8A9199; }
.icon-btn.logout:hover { color: #C1440E; }
.tab-bar { display: flex; gap: 2px; padding: 12px 16px 0; position: sticky; top: 0; background: #1C1F22; z-index: 10; overflow-x: auto; }
.tab-btn { display: flex; align-items: center; gap: 6px; background: transparent; border: none; color: #8A9199; padding: 10px 14px; font-size: 13px; font-weight: 500; cursor: pointer; border-bottom: 2px solid transparent; white-space: nowrap; font-family: 'Inter', sans-serif; transition: color 0.15s; }
.tab-btn.active { color: #E8E6E1; border-bottom-color: #C1440E; }
.tab-btn:hover { color: #E8E6E1; }
.app-main { padding: 20px 16px; max-width: 720px; margin: 0 auto; }
.loading { text-align: center; padding: 60px 20px; color: #8A9199; font-family: 'JetBrains Mono', monospace; font-size: 13px; display: flex; align-items: center; justify-content: center; gap: 8px; }
.tab-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; gap: 12px; }
.tab-header h2 { margin: 0; font-size: 20px; font-weight: 700; }
.tab-sub { margin: 4px 0 0; font-size: 12px; color: #8A9199; font-family: 'JetBrains Mono', monospace; }
.btn-primary { display: flex; align-items: center; gap: 6px; background: #C1440E; color: #1C1F22; border: none; padding: 10px 16px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: filter 0.15s; }
.btn-primary:hover { filter: brightness(1.1); }
.btn-primary.full { width: 100%; justify-content: center; margin-top: 8px; }
.btn-ghost { display: flex; align-items: center; justify-content: center; gap: 4px; background: transparent; border: 1px solid rgba(232,230,225,0.15); color: #E8E6E1; padding: 8px 12px; border-radius: 6px; font-size: 12px; cursor: pointer; margin-top: 12px; width: 100%; }
.btn-ghost:hover { border-color: #C1440E; color: #C1440E; }
.grid { display: flex; flex-direction: column; gap: 12px; }
.card { background: #24282C; border: 1px solid rgba(232,230,225,0.08); border-radius: 8px; padding: 16px; position: relative; }
.card-row-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.card h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
.manifest { padding-top: 34px; }
.manifest-tag { position: absolute; top: 0; left: 0; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #1C1F22; padding: 4px 10px; border-radius: 0 0 6px 0; }
.manifest-head { display: flex; justify-content: space-between; align-items: flex-start; }
.manifest-meta { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; color: #8A9199; font-family: 'JetBrains Mono', monospace; margin: 4px 0 8px; }
.manifest-meta span { display: flex; align-items: center; gap: 4px; }
.manifest-price { font-family: 'JetBrains Mono', monospace; font-size: 16px; font-weight: 700; color: #E8E6E1; margin-bottom: 10px; }
.manifest-notes { font-size: 12px; color: #8A9199; margin: 8px 0 0; line-height: 1.5; }
.progress-track { display: flex; justify-content: space-between; margin: 14px 0 6px; position: relative; }
.progress-track::before { content: ''; position: absolute; top: 5px; left: 5px; right: 5px; height: 1px; background: rgba(232,230,225,0.12); }
.progress-step { display: flex; flex-direction: column; align-items: center; gap: 6px; flex: 1; position: relative; z-index: 1; }
.progress-dot { width: 11px; height: 11px; border-radius: 50%; background: #1C1F22; border: 2px solid rgba(232,230,225,0.2); }
.progress-step.done .progress-dot { background: #C1440E; border-color: #C1440E; }
.progress-step span { font-size: 8.5px; text-align: center; color: #8A9199; font-family: 'JetBrains Mono', monospace; line-height: 1.2; max-width: 60px; }
.progress-step.done span { color: #E8E6E1; }
.tag { display: inline-block; font-size: 10px; font-family: 'JetBrains Mono', monospace; padding: 2px 7px; border: 1px solid; border-radius: 3px; text-transform: uppercase; letter-spacing: 0.03em; }
.muted-line { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #8A9199; margin: 6px 0; }
.contact-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 8px 0; }
.contact-btn { display: flex; align-items: center; gap: 5px; font-size: 12px; color: #E8E6E1; background: rgba(232,230,225,0.06); padding: 6px 10px; border-radius: 5px; text-decoration: none; font-family: 'JetBrains Mono', monospace; }
.contact-btn:hover { background: rgba(193,68,14,0.2); color: #C1440E; }
.chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
.chip { background: transparent; border: 1px solid rgba(232,230,225,0.15); color: #8A9199; padding: 6px 12px; border-radius: 14px; font-size: 12px; cursor: pointer; }
.chip.active { border-color: #C1440E; color: #C1440E; background: rgba(193,68,14,0.1); }
.chip.small { padding: 4px 9px; font-size: 11px; }
.stage-select { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 24px; }
.stat-card { background: #24282C; border: 1px solid rgba(232,230,225,0.08); border-radius: 8px; padding: 14px; display: flex; flex-direction: column; gap: 6px; }
.stat-card.highlight { border-color: #C1440E; grid-column: span 2; }
.stat-label { display: flex; align-items: center; gap: 5px; font-size: 11px; color: #8A9199; font-family: 'JetBrains Mono', monospace; text-transform: uppercase; letter-spacing: 0.03em; }
.stat-value { font-size: 20px; font-weight: 700; font-family: 'JetBrains Mono', monospace; }
.section-label { font-size: 13px; color: #8A9199; text-transform: uppercase; letter-spacing: 0.04em; font-family: 'JetBrains Mono', monospace; margin: 0 0 12px; }
.expense-list { display: flex; flex-direction: column; gap: 8px; }
.expense-row { display: flex; justify-content: space-between; align-items: center; background: #24282C; border: 1px solid rgba(232,230,225,0.08); border-radius: 8px; padding: 12px 14px; }
.expense-row strong { display: block; font-size: 13px; }
.expense-row .muted-line { margin: 2px 0 0; }
.expense-right { display: flex; align-items: center; gap: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; }
.empty { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 50px 20px; color: #8A9199; border: 1px dashed rgba(232,230,225,0.15); border-radius: 8px; }
.empty-title { font-size: 14px; font-weight: 600; color: #E8E6E1; margin: 4px 0 0; }
.empty-hint { font-size: 12px; margin: 0; max-width: 280px; }
.icon-btn { background: transparent; border: none; color: #8A9199; cursor: pointer; padding: 4px; display: flex; }
.icon-btn:hover { color: #E8E6E1; }
.icon-btn.muted:hover { color: #C1440E; }
.modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: flex-end; z-index: 100; }
.modal { background: #1C1F22; border-radius: 14px 14px 0 0; width: 100%; max-height: 88vh; overflow-y: auto; padding: 20px; border-top: 1px solid rgba(232,230,225,0.1); }
.modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.modal-head h3 { margin: 0; font-size: 16px; }
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; font-size: 12px; color: #8A9199; }
.field input, .field select, .field textarea { background: #24282C; border: 1px solid rgba(232,230,225,0.12); color: #E8E6E1; padding: 10px 12px; border-radius: 6px; font-size: 14px; font-family: 'Inter', sans-serif; }
.field textarea { min-height: 70px; resize: vertical; }
.field input:focus, .field select:focus, .field textarea:focus { outline: none; border-color: #C1440E; }
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (min-width: 640px) { .modal-backdrop { align-items: center; justify-content: center; } .modal { border-radius: 12px; max-width: 480px; } }
`;
