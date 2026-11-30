import { useMemo, useState } from 'react';
import { addDays, format, parseISO } from 'date-fns';
import { IconPaw, IconInbox, IconPhoto, IconPlus, IconCalendarPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { Aufenthalte, Reservierungsanfragen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate, lookupKey } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import {
  CalendarWidget, useCalendar,
  type CalendarEvent, type CalendarTone,
} from '@/components/widgets/CalendarWidget';

type Filter = 'all' | 'now' | 'portrait';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { aufenthalte, setAufenthalte, reservierungsanfragen, fetchAll } = data;
  const footerFor = (top: { type: string; record: unknown }) => {
    if (top.type === 'aufenthalte') {
      const a = top.record as Aufenthalte;
      if (lookupKey(a.fields.status) === 'storniert' || a.fields.portraet_gesendet) return undefined;
      const hasPortrait = !!a.fields.portraet_titel;
      const go = hasPortrait
        ? flowActionFor('aufenthalte', 'portraet_gesendet', a.record_id, 'true')
        : flowActionFor('aufenthalte', 'portraet_titel', a.record_id);
      return go ? { label: hasPortrait ? tx('Porträt als gesendet markieren') : tx('Porträt erstellen'), onClick: go } : undefined;
    }
    if (top.type === 'reservierungsanfragen') {
      const r = top.record as Reservierungsanfragen;
      const st = lookupKey(r.fields.bearbeitungsstatus);
      if (st === 'bestaetigt' || st === 'abgelehnt') return undefined;
      const go = flowActionFor('reservierungsanfragen', 'antwortnotiz', r.record_id);
      return go ? { label: tx('Anfrage bearbeiten'), onClick: go } : undefined;
    }
    return undefined;
  };
  const crud = useEntityCrud(data, { footer: footerFor });
  const enrichedAufenthalte = crud.enriched.aufenthalte;

  const clock = useClock();
  const cal = useCalendar({ initialView: 'month' });
  const [filter, setFilter] = useState<Filter>('all');

  const today = format(clock, 'yyyy-MM-dd');
  const in7 = format(addDays(clock, 7), 'yyyy-MM-dd');

  const live = useMemo(
    () => enrichedAufenthalte.filter(a => lookupKey(a.fields.status) !== 'storniert'),
    [enrichedAufenthalte],
  );
  const current = live.filter(a =>
    lookupKey(a.fields.status) !== 'abgeschlossen'
    && (a.fields.anreise ?? '9') <= today && (a.fields.abreise ?? '') >= today);
  const portraitOpen = live
    .filter(a => !a.fields.portraet_gesendet || !a.fields.portraet_titel)
    .filter(a => (a.fields.anreise ?? '9') <= in7)
    .sort((a, b) => (a.fields.anreise ?? '').localeCompare(b.fields.anreise ?? ''));

  const newRequests = useMemo(
    () => reservierungsanfragen
      .filter(r => { const k = lookupKey(r.fields.bearbeitungsstatus); return !k || k === 'neu' || k === 'in_pruefung'; })
      .sort((a, b) => (a.fields.wunsch_von ?? '').localeCompare(b.fields.wunsch_von ?? '')),
    [reservierungsanfragen],
  );

  // An- und Abreisen der nächsten 7 Tage (heute inklusive)
  const moves = useMemo(() => {
    const out: { key: string; a: (typeof live)[number]; kind: 'an' | 'ab'; date: string }[] = [];
    for (const a of live) {
      const st = lookupKey(a.fields.status);
      if (a.fields.anreise && a.fields.anreise >= today && a.fields.anreise <= in7 && st !== 'abgeschlossen') {
        out.push({ key: `an:${a.record_id}`, a, kind: 'an', date: a.fields.anreise });
      }
      if (a.fields.abreise && a.fields.abreise >= today && a.fields.abreise <= in7 && st !== 'abgeschlossen') {
        out.push({ key: `ab:${a.record_id}`, a, kind: 'ab', date: a.fields.abreise });
      }
    }
    return out.sort((x, y) => (x.date ?? '').localeCompare(y.date ?? ''));
  }, [live, today, in7]);

  const shown = filter === 'now' ? current : filter === 'portrait' ? portraitOpen : live;

  const toneFor = (a: Aufenthalte): CalendarTone => {
    const k = lookupKey(a.fields.status);
    if (k === 'aktiv') return 'success';
    if (k === 'abgeschlossen') return 'default';
    return 'primary';
  };

  const events: CalendarEvent[] = shown
    .filter(a => !!a.fields.anreise)
    .map(a => ({
      id: `aufenthalt:${a.record_id}`,
      start: a.fields.anreise!,
      end: a.fields.abreise,
      allDay: true,
      title: a.hundName || tx('Ohne Hund'),
      subtitle: a.fields.unterbringung?.label,
      tone: toneFor(a),
    }));

  const reschedule = (eventId: string, newStart: string, newEnd?: string) => {
    const id = eventId.split(':')[1];
    const old = aufenthalte.find(a => a.record_id === id);
    if (!id || !old) return;
    const patch: Partial<Aufenthalte['fields']> = { anreise: newStart.slice(0, 10), ...(newEnd ? { abreise: newEnd.slice(0, 10) } : {}) };
    const before = { anreise: old.fields.anreise, abreise: old.fields.abreise };
    setAufenthalte(prev => prev.map(a => a.record_id === id ? { ...a, fields: { ...a.fields, ...patch } } : a));
    LivingAppsService.updateAufenthalteEntry(id, patch).catch(() => { void fetchAll(); });
    undoToast(tx`${old.fields.portraet_titel ?? tx('Aufenthalt')} verschoben`, () => {
      setAufenthalte(prev => prev.map(a => a.record_id === id ? { ...a, fields: { ...a.fields, ...before } } : a));
      LivingAppsService.updateAufenthalteEntry(id, before).catch(() => { void fetchAll(); });
    });
  };

  const portraitAction = (a: Aufenthalte) => {
    if (a.fields.portraet_gesendet && a.fields.portraet_titel) return undefined;
    const hasPortrait = !!a.fields.portraet_titel;
    const go = hasPortrait
      ? flowActionFor('aufenthalte', 'portraet_gesendet', a.record_id, 'true')
      : flowActionFor('aufenthalte', 'portraet_titel', a.record_id);
    return go ? { label: hasPortrait ? tx('Senden') : tx('Erstellen'), onClick: go } : undefined;
  };

  const arrivals = moves.filter(m => m.date === today && m.kind === 'an').map(m => m.a.hundName);
  const departures = moves.filter(m => m.date === today && m.kind === 'ab').map(m => m.a.hundName);
  const dayLabel = (d: string) => d === today ? tx('Heute') : format(parseISO(d), 'EEE dd.MM.', { locale: dateFnsLocale() });

  let context: string;
  if (arrivals.length > 0 && departures.length > 0) context = tx`Heute reisen ${namen(arrivals)} an — ${namen(departures)} gehen heim.`;
  else if (arrivals.length > 0) context = tx`Heute reisen ${namen(arrivals)} an.`;
  else if (departures.length > 0) context = tx`Heute gehen ${namen(departures)} wieder heim.`;
  else if (current.length > 0) context = tx`Zu Gast sind gerade ${namen(current.map(a => a.hundName))}.`;
  else if (newRequests.length > 0) context = tx`Neue Anfrage von ${namen(newRequests.map(r => r.fields.anfrage_vorname ?? ''))} wartet auf dich.`;
  else context = tx('Gerade ist es ruhig im Haus.');

  const newRequestLink = (
    <Button asChild variant="outline" size="sm">
      <a href="#/intents/aufenthalt-planen"><IconCalendarPlus size={16} className="shrink-0" /> {tx('Aufenthalt planen')}</a>
    </Button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {newRequestLink}
          {crud.hunde.canWrite && (
            <Button size="sm" onClick={() => crud.hunde.openCreate({})}>
              <IconPlus size={16} className="shrink-0" /> {tx('Neuer Hund')}
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Gerade zu Gast')}
              value={current.length}
              icon={<IconPaw size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => f === 'now' ? 'all' : 'now')}
              active={filter === 'now'}
            />
            <StatStripItem
              title={tx('Porträt offen')}
              value={portraitOpen.length}
              tone={portraitOpen.length > 0 ? 'warning' : 'default'}
              icon={<IconPhoto size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => f === 'portrait' ? 'all' : 'portrait')}
              active={filter === 'portrait'}
            />
            <StatStripItem
              title={tx('Offene Anfragen')}
              value={newRequests.length}
              icon={<IconInbox size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <CalendarWidget
            events={events}
            view={cal.view}
            referenceDate={cal.cursor}
            locale={dateFnsLocale()}
            onViewChange={cal.setView}
            onCursorChange={cal.setCursor}
            onEventClick={ev => {
              const rec = aufenthalte.find(a => a.record_id === ev.id.split(':')[1]);
              if (rec) crud.aufenthalte.openDetail(rec);
            }}
            onEventDrop={reschedule}
            onEventResize={reschedule}
            onRangeCreate={crud.aufenthalte.canWrite ? (start, end) => crud.aufenthalte.openCreate({
              anreise: format(start, 'yyyy-MM-dd'),
              abreise: format(end, 'yyyy-MM-dd'),
              status: 'geplant',
            }) : undefined}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Neue Reservierungsanfragen')}
              items={newRequests.map(r => ({
                id: r.record_id,
                title: `${r.fields.anfrage_vorname ?? ''} ${r.fields.anfrage_nachname ?? ''} · ${r.fields.anfrage_hund_name ?? ''}`.trim(),
                secondLine: (
                  <>
                    <span className="font-medium text-primary">{r.fields.bearbeitungsstatus?.label ?? tx('Neu')}</span>
                    <span className="text-muted-foreground"> · {formatDate(r.fields.wunsch_von)} – {formatDate(r.fields.wunsch_bis)}</span>
                  </>
                ),
                action: (() => {
                  const go = flowActionFor('reservierungsanfragen', 'antwortnotiz', r.record_id);
                  return go ? { label: tx('Bearbeiten'), onClick: go } : undefined;
                })(),
              }))}
              onItemClick={id => { const r = reservierungsanfragen.find(x => x.record_id === id); if (r) crud.reservierungsanfragen.openDetail(r); }}
              empty={{ text: tx('Keine offenen Anfragen — alles beantwortet.') }}
            />
            <WorkList
              title={tx('Anreise & Abreise — nächste 7 Tage')}
              items={moves.map(m => ({
                id: m.a.record_id,
                title: m.a.hundName || tx('Ohne Hund'),
                secondLine: (
                  <>
                    <span className={m.kind === 'an' ? 'font-medium text-emerald-600' : 'font-medium text-amber-600'}>
                      {m.kind === 'an' ? tx('Anreise') : tx('Abreise')}
                    </span>
                    <span className="text-muted-foreground"> · {dayLabel(m.date)}</span>
                  </>
                ),
              }))}
              onItemClick={id => { const r = aufenthalte.find(x => x.record_id === id); if (r) crud.aufenthalte.openDetail(r); }}
              empty={{ text: tx('Keine Anreisen oder Abreisen in den nächsten 7 Tagen.') }}
            />
            <WorkList
              title={tx('Porträt fehlt oder nicht gesendet')}
              items={portraitOpen.map(a => ({
                id: a.record_id,
                title: a.hundName || tx('Ohne Hund'),
                secondLine: (
                  <>
                    <span className="font-medium text-amber-600">
                      {a.fields.portraet_titel ? tx('Noch nicht gesendet') : tx('Porträt fehlt')}
                    </span>
                    <span className="text-muted-foreground"> · {formatDate(a.fields.anreise)}</span>
                  </>
                ),
                action: portraitAction(a),
              }))}
              onItemClick={id => { const r = aufenthalte.find(x => x.record_id === id); if (r) crud.aufenthalte.openDetail(r); }}
              empty={{ text: tx('Alle Porträts sind fertig und gesendet.') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
