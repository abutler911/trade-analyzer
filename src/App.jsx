import { useState, useMemo, useCallback, useEffect } from 'react';

function useIsMobile(breakpoint = 640) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [breakpoint]);
  return isMobile;
}

function computeEaster(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function getAPDHolidays(year) {
  const holidays = [];
  const addHoliday = (name, date) => {
    const start = new Date(date);
    start.setDate(start.getDate() - 2);
    const dates = [];
    for (let i = 0; i < 4; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      dates.push(d.toISOString().split('T')[0]);
    }
    holidays.push({
      name,
      holidayDate: date.toISOString().split('T')[0],
      dates,
    });
  };

  addHoliday("New Year's Day", new Date(year, 0, 1));

  const feb1 = new Date(year, 1, 1);
  const firstSunFeb = new Date(year, 1, 1 + ((7 - feb1.getDay()) % 7));
  const superBowl = new Date(firstSunFeb);
  superBowl.setDate(superBowl.getDate() + 7);
  addHoliday('Super Bowl Sunday', superBowl);

  const easter = computeEaster(year);
  const goodFriday = new Date(easter);
  goodFriday.setDate(goodFriday.getDate() - 2);
  addHoliday('Good Friday', goodFriday);
  addHoliday('Easter Sunday', easter);

  const may31 = new Date(year, 4, 31);
  const memDay = new Date(year, 4, 31 - ((may31.getDay() + 6) % 7));
  addHoliday('Memorial Day', memDay);

  addHoliday('Independence Day', new Date(year, 6, 4));

  const sep1 = new Date(year, 8, 1);
  const laborDay = new Date(year, 8, 1 + ((8 - sep1.getDay()) % 7));
  addHoliday('Labor Day', laborDay);

  const nov1 = new Date(year, 10, 1);
  const firstThuNov = new Date(year, 10, 1 + ((11 - nov1.getDay()) % 7));
  const thanksgiving = new Date(firstThuNov);
  thanksgiving.setDate(thanksgiving.getDate() + 21);
  if (thanksgiving.getMonth() !== 10)
    thanksgiving.setDate(thanksgiving.getDate() - 7);
  addHoliday('Thanksgiving', thanksgiving);

  addHoliday('Christmas Day', new Date(year, 11, 25));

  return holidays;
}

function isInAPDHolidayPeriod(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const year = d.getFullYear();
  const allHolidays = [
    ...getAPDHolidays(year - 1),
    ...getAPDHolidays(year),
    ...getAPDHolidays(year + 1),
  ];
  for (const h of allHolidays) {
    if (h.dates.includes(dateStr)) return h.name;
  }
  return null;
}

function getDatesInRange(start, days) {
  if (!start || !days || days < 1) return [];
  const dates = [];
  const s = new Date(start + 'T00:00:00');
  for (let i = 0; i < days; i++) {
    const d = new Date(s);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

function formatDate(dateStr, short) {
  const d = new Date(dateStr + 'T00:00:00');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  if (short) return `${months[d.getMonth()]} ${d.getDate()}`;
  return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;
}

function PairingInput({ tag, pairing, onChange }) {
  const accent = tag === 'OUT' ? '#f87171' : '#4ade80';
  const bg = tag === 'OUT' ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.12)';
  return (
    <div style={st.pairingCard}>
      <span style={{ ...st.tag, background: bg, color: accent }}>
        {tag === 'OUT' ? 'TRADING OUT OF' : 'TRADING INTO'}
      </span>
      <div style={st.inputCol}>
        <div style={st.inputGroup}>
          <label style={st.label}>Pairing #</label>
          <input
            style={st.input}
            type='text'
            placeholder='e.g. L1234'
            value={pairing.number}
            onChange={(e) => onChange({ ...pairing, number: e.target.value })}
          />
        </div>
        <div style={st.inputRowInner}>
          <div style={{ ...st.inputGroup, flex: 1 }}>
            <label style={st.label}>Report Date</label>
            <input
              style={st.input}
              type='date'
              value={pairing.start}
              onChange={(e) => onChange({ ...pairing, start: e.target.value })}
            />
          </div>
          <div style={{ ...st.inputGroup, width: 72 }}>
            <label style={st.label}>Days</label>
            <input
              style={{ ...st.input, textAlign: 'center' }}
              type='number'
              min='1'
              max='30'
              placeholder='4'
              value={pairing.days}
              onChange={(e) =>
                onChange({
                  ...pairing,
                  days:
                    e.target.value === ''
                      ? ''
                      : Math.max(1, parseInt(e.target.value, 10) || 1),
                })
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DayRow({ date, a, r, onChangeA, onChangeR, holidayName, mobile }) {
  const diff = a - r;
  const diffColor = diff > 0 ? '#4ade80' : diff < 0 ? '#f87171' : '#475569';
  return (
    <div style={st.dayRow}>
      <div style={st.dayInfo}>
        <span style={st.dayDate}>{formatDate(date, mobile)}</span>
        {holidayName && <span style={st.holidayBadge}>APD</span>}
      </div>
      <div style={st.dayInputs}>
        <input
          style={st.arInput}
          type='number'
          min='0'
          value={a ?? ''}
          onChange={(e) =>
            onChangeA(
              e.target.value === ''
                ? 0
                : Math.max(0, parseInt(e.target.value, 10) || 0)
            )
          }
        />
        <input
          style={st.arInput}
          type='number'
          min='0'
          value={r ?? ''}
          onChange={(e) =>
            onChangeR(
              e.target.value === ''
                ? 0
                : Math.max(0, parseInt(e.target.value, 10) || 0)
            )
          }
        />
        <div
          style={{ ...st.diffBox, color: diffColor, borderColor: diffColor }}
        >
          {diff > 0 ? '+' : ''}
          {diff}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const mobile = useIsMobile();
  const [tradingOut, setTradingOut] = useState({
    number: '',
    start: '',
    days: '',
  });
  const [tradingInto, setTradingInto] = useState({
    number: '',
    start: '',
    days: '',
  });
  const [dayData, setDayData] = useState({});

  const outDates = useMemo(
    () => getDatesInRange(tradingOut.start, tradingOut.days),
    [tradingOut.start, tradingOut.days]
  );
  const intoDates = useMemo(
    () => getDatesInRange(tradingInto.start, tradingInto.days),
    [tradingInto.start, tradingInto.days]
  );
  const intoSet = useMemo(() => new Set(intoDates), [intoDates]);
  const outSet = useMemo(() => new Set(outDates), [outDates]);

  const daysToBeDropped = useMemo(
    () => outDates.filter((d) => !intoSet.has(d)),
    [outDates, intoSet]
  );
  const daysToBeAdded = useMemo(
    () => intoDates.filter((d) => !outSet.has(d)),
    [intoDates, outSet]
  );
  const overlapDates = useMemo(
    () => outDates.filter((d) => intoSet.has(d)),
    [outDates, intoSet]
  );

  const hasDates = daysToBeDropped.length > 0 || daysToBeAdded.length > 0;

  const getA = useCallback((d) => dayData[d]?.a ?? 0, [dayData]);
  const getR = useCallback((d) => dayData[d]?.r ?? 0, [dayData]);
  const setA = useCallback(
    (d, v) =>
      setDayData((prev) => ({
        ...prev,
        [d]: { ...prev[d], a: v, r: prev[d]?.r ?? 0 },
      })),
    []
  );
  const setR = useCallback(
    (d, v) =>
      setDayData((prev) => ({
        ...prev,
        [d]: { ...prev[d], r: v, a: prev[d]?.a ?? 0 },
      })),
    []
  );

  const droppedHolidays = useMemo(() => {
    const map = {};
    daysToBeDropped.forEach((d) => {
      map[d] = isInAPDHolidayPeriod(d);
    });
    return map;
  }, [daysToBeDropped]);

  const addedHolidays = useMemo(() => {
    const map = {};
    daysToBeAdded.forEach((d) => {
      map[d] = isInAPDHolidayPeriod(d);
    });
    return map;
  }, [daysToBeAdded]);

  const isHolidayMode = useMemo(
    () => daysToBeDropped.some((d) => droppedHolidays[d] !== null),
    [daysToBeDropped, droppedHolidays]
  );

  const hasAnyInput = useMemo(
    () => Object.values(dayData).some((v) => (v.a || 0) > 0 || (v.r || 0) > 0),
    [dayData]
  );

  const analysis = useMemo(() => {
    if (!hasDates || !hasAnyInput) return null;

    const droppedDiffs = daysToBeDropped.map((d) => ({
      date: d,
      a: getA(d),
      r: getR(d),
      diff: getA(d) - getR(d),
    }));
    const addedDiffs = daysToBeAdded.map((d) => ({
      date: d,
      a: getA(d),
      r: getR(d),
      diff: getA(d) - getR(d),
    }));

    if (!isHolidayMode) {
      const negDropped = droppedDiffs.filter((x) => x.diff < 0);
      const negAdded = addedDiffs.filter((x) => x.diff < 0);
      const sumDropped = negDropped.reduce((s, x) => s + x.diff, 0);
      const sumAdded = negAdded.reduce((s, x) => s + x.diff, 0);

      let works;
      if (negDropped.length === 0) {
        works = true;
      } else {
        works = sumAdded < sumDropped;
      }

      return {
        mode: 'cumulative',
        droppedDiffs,
        addedDiffs,
        negDropped,
        negAdded,
        sumDropped,
        sumAdded,
        works,
      };
    } else {
      const negDropped = droppedDiffs
        .filter((x) => x.diff < 0)
        .sort((a, b) => a.diff - b.diff);
      const negAdded = addedDiffs
        .filter((x) => x.diff < 0)
        .sort((a, b) => a.diff - b.diff);

      let works = true;
      const matchups = [];

      if (negDropped.length === 0) {
        works = true;
      } else {
        const usedAdded = new Set();
        for (const drop of negDropped) {
          let matched = false;
          for (let i = 0; i < negAdded.length; i++) {
            if (!usedAdded.has(i) && negAdded[i].diff < drop.diff) {
              matchups.push({ dropped: drop, added: negAdded[i] });
              usedAdded.add(i);
              matched = true;
              break;
            }
          }
          if (!matched) {
            matchups.push({ dropped: drop, added: null });
            works = false;
          }
        }
      }

      return {
        mode: 'day-by-day',
        droppedDiffs,
        addedDiffs,
        negDropped,
        negAdded,
        matchups,
        works,
      };
    }
  }, [
    hasDates,
    hasAnyInput,
    daysToBeDropped,
    daysToBeAdded,
    getA,
    getR,
    isHolidayMode,
  ]);

  function handleReset() {
    setTradingOut({ number: '', start: '', days: '' });
    setTradingInto({ number: '', start: '', days: '' });
    setDayData({});
  }

  return (
    <div style={st.container}>
      <header style={st.header}>
        <div style={st.titleRow}>
          <h1 style={{ ...st.title, fontSize: mobile ? 14 : 16 }}>
            SHIFT TRADE ANALYZER
          </h1>
          {(tradingOut.start || tradingInto.start) && (
            <button style={st.resetBtn} onClick={handleReset}>
              RESET
            </button>
          )}
        </div>
      </header>

      <div
        style={{ ...st.grid, gridTemplateColumns: mobile ? '1fr' : '1fr 1fr' }}
      >
        <PairingInput tag='OUT' pairing={tradingOut} onChange={setTradingOut} />
        <PairingInput
          tag='IN'
          pairing={tradingInto}
          onChange={setTradingInto}
        />
      </div>

      {overlapDates.length > 0 && (
        <div style={st.overlapBanner}>
          <span style={st.overlapLabel}>OVERLAP</span>
          <span style={st.overlapText}>
            {overlapDates.map((d) => formatDate(d, mobile)).join(', ')}
            <span style={st.overlapNote}> — excluded</span>
          </span>
        </div>
      )}

      {hasDates && isHolidayMode && (
        <div style={st.holidayBanner}>
          <span>⚑</span>
          <span>
            APD holiday period — <strong>day-by-day</strong> formula
          </span>
        </div>
      )}

      {hasDates && !isHolidayMode && daysToBeDropped.length > 0 && (
        <div style={st.modeBanner}>
          No APD holiday — <strong>cumulative</strong> formula
        </div>
      )}

      {hasDates && (
        <div style={st.reservesSection}>
          <div
            style={{
              ...st.grid,
              gridTemplateColumns: mobile ? '1fr' : '1fr 1fr',
            }}
          >
            <div style={st.column}>
              <div
                style={{
                  ...st.columnHeader,
                  borderBottomColor: 'rgba(248,113,113,0.3)',
                }}
              >
                <span style={{ ...st.columnTag, color: '#f87171' }}>
                  DAYS TO BE DROPPED
                </span>
                <span style={st.columnSub}>
                  {tradingOut.number || '—'} · {daysToBeDropped.length} day
                  {daysToBeDropped.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div style={st.arHeaderRow}>
                <span style={st.arHeaderDate}>Date</span>
                <div style={st.arHeaderRight}>
                  <span style={st.arHeaderLabel}>A</span>
                  <span style={st.arHeaderLabel}>R</span>
                  <span style={st.arHeaderLabel}>A−R</span>
                </div>
              </div>
              {daysToBeDropped.length === 0 ? (
                <p style={st.noDays}>All days overlap</p>
              ) : (
                daysToBeDropped.map((d) => (
                  <DayRow
                    key={d}
                    date={d}
                    a={getA(d)}
                    r={getR(d)}
                    onChangeA={(v) => setA(d, v)}
                    onChangeR={(v) => setR(d, v)}
                    holidayName={droppedHolidays[d]}
                    mobile={mobile}
                  />
                ))
              )}
            </div>

            <div style={st.column}>
              <div
                style={{
                  ...st.columnHeader,
                  borderBottomColor: 'rgba(74,222,128,0.3)',
                }}
              >
                <span style={{ ...st.columnTag, color: '#4ade80' }}>
                  DAYS TO BE ADDED
                </span>
                <span style={st.columnSub}>
                  {tradingInto.number || '—'} · {daysToBeAdded.length} day
                  {daysToBeAdded.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div style={st.arHeaderRow}>
                <span style={st.arHeaderDate}>Date</span>
                <div style={st.arHeaderRight}>
                  <span style={st.arHeaderLabel}>A</span>
                  <span style={st.arHeaderLabel}>R</span>
                  <span style={st.arHeaderLabel}>A−R</span>
                </div>
              </div>
              {daysToBeAdded.length === 0 ? (
                <p style={st.noDays}>All days overlap</p>
              ) : (
                daysToBeAdded.map((d) => (
                  <DayRow
                    key={d}
                    date={d}
                    a={getA(d)}
                    r={getR(d)}
                    onChangeA={(v) => setA(d, v)}
                    onChangeR={(v) => setR(d, v)}
                    holidayName={addedHolidays[d]}
                    mobile={mobile}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {analysis && (
        <div
          style={{
            ...st.verdict,
            borderColor: analysis.works ? '#4ade80' : '#f87171',
          }}
        >
          <div style={st.verdictHeader}>
            <span style={st.verdictMode}>
              {analysis.mode === 'cumulative' ? 'CUMULATIVE' : 'DAY-BY-DAY'}{' '}
              ANALYSIS
            </span>
          </div>

          {analysis.mode === 'cumulative' && (
            <div style={st.formulaSection}>
              <div style={st.formulaRow}>
                <span style={st.formulaLabel}>Neg diff (dropped)</span>
                <span
                  style={{
                    ...st.formulaValue,
                    color: analysis.sumDropped < 0 ? '#f87171' : '#475569',
                  }}
                >
                  {analysis.negDropped.length === 0
                    ? 'none'
                    : analysis.sumDropped}
                </span>
              </div>
              <div style={st.formulaRow}>
                <span style={st.formulaLabel}>Neg diff (added)</span>
                <span
                  style={{
                    ...st.formulaValue,
                    color: analysis.sumAdded < 0 ? '#4ade80' : '#475569',
                  }}
                >
                  {analysis.negAdded.length === 0 ? 'none' : analysis.sumAdded}
                </span>
              </div>
              {analysis.negDropped.length === 0 ? (
                <div style={st.formulaNote}>
                  No negative differences on dropped days — swap awarded
                </div>
              ) : (
                <div style={st.formulaNote}>
                  Added side {Math.abs(analysis.sumAdded)}{' '}
                  {analysis.works ? '≥' : '<'} dropped side{' '}
                  {Math.abs(analysis.sumDropped)}
                  {analysis.works
                    ? ' — added days worse off'
                    : ' — not worse enough'}
                </div>
              )}
            </div>
          )}

          {analysis.mode === 'day-by-day' && (
            <div style={st.formulaSection}>
              {analysis.negDropped.length === 0 ? (
                <div style={st.formulaNote}>
                  No negative differences on dropped days — swap awarded
                </div>
              ) : (
                analysis.matchups.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      ...st.matchupRow,
                      flexDirection: mobile ? 'column' : 'row',
                      alignItems: mobile ? 'flex-start' : 'center',
                      gap: mobile ? 4 : 10,
                    }}
                  >
                    <div style={st.matchupDay}>
                      <span style={st.matchupDate}>
                        {formatDate(m.dropped.date, mobile)}
                      </span>
                      <span style={{ ...st.matchupDiff, color: '#f87171' }}>
                        {m.dropped.diff}
                      </span>
                    </div>
                    <span
                      style={{
                        ...st.matchupArrow,
                        color: m.added ? '#4ade80' : '#f87171',
                        transform: mobile ? 'rotate(90deg)' : 'none',
                      }}
                    >
                      {m.added ? '→' : '✗'}
                    </span>
                    <div style={st.matchupDay}>
                      {m.added ? (
                        <>
                          <span style={st.matchupDate}>
                            {formatDate(m.added.date, mobile)}
                          </span>
                          <span style={{ ...st.matchupDiff, color: '#4ade80' }}>
                            {m.added.diff}
                          </span>
                        </>
                      ) : (
                        <span style={{ ...st.matchupDate, color: '#f87171' }}>
                          No worse day
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          <div
            style={{
              ...st.verdictResult,
              background: analysis.works
                ? 'rgba(34,197,94,0.08)'
                : 'rgba(239,68,68,0.08)',
            }}
          >
            <span
              style={{
                ...st.verdictIcon,
                color: analysis.works ? '#4ade80' : '#f87171',
              }}
            >
              {analysis.works ? '✓' : '✗'}
            </span>
            <span
              style={{
                ...st.verdictText,
                color: analysis.works ? '#4ade80' : '#f87171',
              }}
            >
              {analysis.works ? 'SWAP AWARDED' : 'SWAP DENIED'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

const st = {
  container: {
    fontFamily: "'Instrument Sans', sans-serif",
    background: '#0a0a0f',
    color: '#e2e8f0',
    minHeight: '100vh',
    padding: '20px 12px',
    maxWidth: 760,
    margin: '0 auto',
  },
  header: {
    marginBottom: 20,
    borderBottom: '1px solid rgba(148,163,184,0.1)',
    paddingBottom: 12,
  },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: "'DM Mono', monospace",
    fontWeight: 500,
    letterSpacing: '0.08em',
    color: '#f8fafc',
    margin: 0,
  },
  resetBtn: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    letterSpacing: '0.06em',
    background: 'rgba(148,163,184,0.08)',
    border: '1px solid rgba(148,163,184,0.15)',
    color: '#94a3b8',
    padding: '6px 14px',
    borderRadius: 4,
    cursor: 'pointer',
    flexShrink: 0,
  },
  grid: {
    display: 'grid',
    gap: 12,
    marginBottom: 16,
  },
  pairingCard: {
    background: 'rgba(148,163,184,0.04)',
    border: '1px solid rgba(148,163,184,0.1)',
    borderRadius: 6,
    padding: 14,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  tag: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    fontWeight: 500,
    letterSpacing: '0.08em',
    padding: '3px 8px',
    borderRadius: 3,
    alignSelf: 'flex-start',
  },
  inputCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  inputRowInner: {
    display: 'flex',
    gap: 8,
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
  },
  label: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    color: '#475569',
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  },
  input: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 14,
    background: 'rgba(0,0,0,0.4)',
    border: '1px solid rgba(148,163,184,0.12)',
    borderRadius: 4,
    color: '#e2e8f0',
    padding: '10px',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box',
  },
  overlapBanner: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#94a3b8',
    background: 'rgba(148,163,184,0.05)',
    border: '1px solid rgba(148,163,184,0.08)',
    borderRadius: 4,
    padding: '8px 12px',
    marginBottom: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  overlapLabel: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 9,
    letterSpacing: '0.08em',
    background: 'rgba(148,163,184,0.1)',
    padding: '2px 6px',
    borderRadius: 2,
    color: '#64748b',
    flexShrink: 0,
  },
  overlapText: { fontSize: 11 },
  overlapNote: { color: '#475569' },
  holidayBanner: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#fbbf24',
    background: 'rgba(251,191,36,0.06)',
    border: '1px solid rgba(251,191,36,0.15)',
    borderRadius: 4,
    padding: '8px 12px',
    marginBottom: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  modeBanner: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#94a3b8',
    background: 'rgba(148,163,184,0.04)',
    border: '1px solid rgba(148,163,184,0.08)',
    borderRadius: 4,
    padding: '8px 12px',
    marginBottom: 12,
  },
  reservesSection: { marginBottom: 20 },
  column: {
    background: 'rgba(148,163,184,0.04)',
    border: '1px solid rgba(148,163,184,0.08)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  columnHeader: {
    padding: '10px 12px',
    borderBottom: '1px solid',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  columnTag: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    fontWeight: 500,
    letterSpacing: '0.06em',
  },
  columnSub: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    color: '#475569',
  },
  arHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 12px',
    borderBottom: '1px solid rgba(148,163,184,0.06)',
  },
  arHeaderDate: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 9,
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  arHeaderRight: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
  },
  arHeaderLabel: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 9,
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    width: 40,
    textAlign: 'center',
  },
  noDays: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#334155',
    padding: '16px 12px',
    textAlign: 'center',
    margin: 0,
  },
  dayRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '6px 12px',
    borderBottom: '1px solid rgba(148,163,184,0.04)',
  },
  dayInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    minWidth: 0,
    flex: 1,
  },
  dayDate: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#94a3b8',
    whiteSpace: 'nowrap',
  },
  holidayBadge: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 8,
    letterSpacing: '0.06em',
    background: 'rgba(251,191,36,0.15)',
    color: '#fbbf24',
    padding: '1px 4px',
    borderRadius: 2,
    flexShrink: 0,
  },
  dayInputs: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  arInput: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 14,
    width: 42,
    textAlign: 'center',
    background: 'rgba(0,0,0,0.4)',
    border: '1px solid rgba(148,163,184,0.12)',
    borderRadius: 3,
    color: '#f8fafc',
    padding: '6px 2px',
    outline: 'none',
  },
  diffBox: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 12,
    fontWeight: 500,
    width: 40,
    textAlign: 'center',
    padding: '6px 0',
    borderRadius: 3,
    border: '1px solid',
    borderColor: 'rgba(148,163,184,0.1)',
  },
  verdict: {
    border: '1px solid',
    borderRadius: 6,
    overflow: 'hidden',
  },
  verdictHeader: {
    padding: '10px 14px',
    borderBottom: '1px solid rgba(148,163,184,0.08)',
  },
  verdictMode: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    fontWeight: 500,
    letterSpacing: '0.08em',
    color: '#64748b',
  },
  formulaSection: {
    padding: '12px 14px',
  },
  formulaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '4px 0',
  },
  formulaLabel: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#94a3b8',
  },
  formulaValue: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 16,
    fontWeight: 500,
  },
  formulaNote: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    color: '#475569',
    marginTop: 8,
    lineHeight: 1.5,
  },
  matchupRow: {
    display: 'flex',
    padding: '6px 0',
    borderBottom: '1px solid rgba(148,163,184,0.04)',
  },
  matchupDay: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  matchupDate: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 11,
    color: '#94a3b8',
  },
  matchupDiff: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 13,
    fontWeight: 500,
  },
  matchupArrow: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 14,
    fontWeight: 500,
    flexShrink: 0,
  },
  verdictResult: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: '14px 16px',
  },
  verdictIcon: {
    fontSize: 20,
    fontWeight: 700,
  },
  verdictText: {
    fontFamily: "'DM Mono', monospace",
    fontSize: 14,
    fontWeight: 500,
    letterSpacing: '0.08em',
  },
};
