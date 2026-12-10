import { useState, type ReactNode } from 'react';
import { IconAlert, IconCheck, IconInfo } from './icons';

export function Tip({ text }: { text: string }) {
  const [o, setO] = useState(false);
  return (
    <span className="relative inline-flex ml-1.5">
      <button type="button" onClick={() => setO(!o)} onMouseEnter={() => setO(true)} onMouseLeave={() => setO(false)}
        className="text-slate-400 hover:text-brand-600 transition" aria-label="Açıklama"><IconInfo className="w-4 h-4" /></button>
      {o && <span className="absolute z-30 left-6 -top-1 w-72 p-3 text-xs leading-relaxed bg-slate-900 text-slate-100 rounded-lg shadow-xl fade-up">{text}</span>}
    </span>
  );
}

export function Field(props: {
  label: string; unit?: string; tip?: string; range?: string; assumed?: boolean; required?: boolean;
  value: number | undefined | null; onChange: (v: number | undefined) => void; step?: number; error?: boolean;
  percent?: boolean; placeholder?: string;
}) {
  const shown = props.value == null ? '' : props.percent ? +(props.value * 100).toFixed(4) : props.value;
  return (
    <label className="block group">
      <span className="flex items-center text-sm font-medium text-slate-700">
        {props.label}{props.required && <span className="text-rose-500 ml-0.5">*</span>}
        {props.tip && <Tip text={props.tip} />}
        {props.assumed && <span className="ml-auto px-2 py-0.5 text-[10px] tracking-wide rounded-full bg-amber-100 text-amber-800 font-semibold">VARSAYIM</span>}
      </span>
      <div className={`mt-1.5 flex rounded-lg border bg-white transition focus-within:ring-4 ${props.error ? 'border-rose-300 focus-within:ring-rose-100' : 'border-slate-300 focus-within:border-brand-500 focus-within:ring-brand-100'}`}>
        <input type="number" inputMode="decimal" step={props.step ?? 'any'} value={shown} placeholder={props.placeholder}
          onChange={e => {
            const s = e.target.value.replace(',', '.');
            if (s === '') return props.onChange(undefined);
            const n = parseFloat(s);
            if (Number.isFinite(n)) props.onChange(props.percent ? n / 100 : n);
          }}
          className="w-full rounded-lg px-3.5 py-2.5 text-[15px] bg-transparent outline-none placeholder:text-slate-300" />
        {props.unit && <span className="px-3 flex items-center text-sm text-slate-500 border-l border-slate-200 bg-slate-50 rounded-r-lg whitespace-nowrap">{props.unit}</span>}
      </div>
      {props.range && <span className="block mt-1 text-xs text-slate-400">Tipik: {props.range}</span>}
    </label>
  );
}

export function TextField({ label, value, onChange, type = 'text', placeholder, required }:
  { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">{label}{required && <span className="text-rose-500 ml-0.5">*</span>}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100 placeholder:text-slate-300" />
    </label>
  );
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <section className={`bg-white rounded-2xl shadow-sm ring-1 ring-slate-200/70 p-6 fade-up ${className}`}>{children}</section>;

export const SectionTitle = ({ children, sub, right }: { children: ReactNode; sub?: string; right?: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 mb-5">
    <div><h3 className="text-base font-semibold text-slate-900">{children}</h3>{sub && <p className="text-sm text-slate-500 mt-0.5">{sub}</p>}</div>
    {right}
  </div>
);

export function Alert({ level, children }: { level: 'error' | 'warn' | 'info' | 'ok'; children: ReactNode }) {
  const c = { error: 'bg-rose-50 text-rose-800 ring-rose-200', warn: 'bg-amber-50 text-amber-900 ring-amber-200',
    info: 'bg-sky-50 text-sky-900 ring-sky-200', ok: 'bg-emerald-50 text-emerald-900 ring-emerald-200' }[level];
  const I = level === 'ok' ? IconCheck : level === 'info' ? IconInfo : IconAlert;
  return <div className={`flex gap-2.5 items-start rounded-lg ring-1 px-3.5 py-2.5 text-sm ${c}`}><I className="w-4.5 h-4.5 mt-0.5 shrink-0" /><div>{children}</div></div>;
}

export const Btn = ({ children, onClick, kind = 'primary', disabled, icon, size = 'md' }:
  { children?: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'soft'; disabled?: boolean; icon?: ReactNode; size?: 'md' | 'lg' }) => {
  const c = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20',
    ghost: 'bg-white ring-1 ring-slate-300 text-slate-700 hover:bg-slate-50',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
    danger: 'bg-white ring-1 ring-rose-200 text-rose-700 hover:bg-rose-50',
  }[kind];
  return <button type="button" disabled={disabled} onClick={onClick}
    className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition active:scale-[.98] disabled:opacity-40 disabled:cursor-not-allowed ${size === 'lg' ? 'px-5 py-3 text-[15px]' : 'px-4 py-2 text-sm'} ${c}`}>{icon}{children}</button>;
};

export const fmt = (n: number, d = 0) => Number.isFinite(n) ? n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
