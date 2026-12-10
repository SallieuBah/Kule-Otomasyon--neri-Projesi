import { useState, type ReactNode } from 'react';

export function Tip({ text }: { text: string }) {
  const [o, setO] = useState(false);
  return (
    <span className="relative inline-block ml-1">
      <button type="button" onClick={() => setO(!o)} onMouseEnter={() => setO(true)} onMouseLeave={() => setO(false)}
        className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 text-xs font-bold hover:bg-sky-200" aria-label="Açıklama">?</button>
      {o && <span className="absolute z-20 left-6 top-0 w-64 p-2 text-xs bg-slate-800 text-white rounded shadow-lg">{text}</span>}
    </span>
  );
}

export function Field(props: {
  label: string; unit?: string; tip?: string; range?: string; assumed?: boolean;
  value: number | undefined | null; onChange: (v: number | undefined) => void; step?: number; error?: boolean;
  percent?: boolean;
}) {
  const shown = props.value == null ? '' : props.percent ? +(props.value * 100).toFixed(4) : props.value;
  return (
    <label className="block">
      <span className="flex items-center text-sm font-medium text-slate-700">
        {props.label}
        {props.tip && <Tip text={props.tip + (props.range ? ` Tipik aralık: ${props.range}.` : '')} />}
        {props.assumed && <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-amber-100 text-amber-800 font-semibold">VARSAYIM</span>}
      </span>
      <div className="mt-1 flex">
        <input type="number" inputMode="decimal" step={props.step ?? 'any'} value={shown}
          onChange={e => {
            const s = e.target.value.replace(',', '.');
            if (s === '') return props.onChange(undefined);
            const n = parseFloat(s);
            if (Number.isFinite(n)) props.onChange(props.percent ? n / 100 : n);
          }}
          className={`w-full rounded-l-md border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-400 ${props.error ? 'border-red-400 bg-red-50' : 'border-slate-300'}`} />
        {props.unit && <span className="px-3 py-2 rounded-r-md border border-l-0 border-slate-300 bg-slate-50 text-sm text-slate-600 whitespace-nowrap">{props.unit}</span>}
      </div>
    </label>
  );
}

export function TextField({ label, value, onChange, type = 'text', placeholder }:
  { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)}
        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-400" />
    </label>
  );
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-5 ${className}`}>{children}</div>;

export function Alert({ level, children }: { level: 'error' | 'warn' | 'info' | 'ok'; children: ReactNode }) {
  const c = { error: 'bg-red-50 border-red-300 text-red-800', warn: 'bg-amber-50 border-amber-300 text-amber-900',
    info: 'bg-sky-50 border-sky-200 text-sky-900', ok: 'bg-emerald-50 border-emerald-300 text-emerald-900' }[level];
  const icon = { error: '⛔', warn: '⚠️', info: 'ℹ️', ok: '✅' }[level];
  return <div className={`border rounded-md px-3 py-2 text-sm ${c}`}>{icon} {children}</div>;
}

export const Btn = ({ children, onClick, kind = 'primary', disabled }:
  { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }) => {
  const c = { primary: 'bg-sky-600 text-white hover:bg-sky-700', ghost: 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50',
    danger: 'bg-white border border-red-300 text-red-700 hover:bg-red-50' }[kind];
  return <button type="button" disabled={disabled} onClick={onClick}
    className={`px-4 py-2 rounded-md text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed ${c}`}>{children}</button>;
};

export const fmt = (n: number, d = 0) => Number.isFinite(n) ? n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
