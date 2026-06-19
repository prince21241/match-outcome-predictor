import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BarChart3,
  ChevronDown,
  History,
  RotateCcw,
  Save,
  Shield,
  Swords,
  Trophy
} from "lucide-react";
import "./main.css";

const teams = [
  {
    id: "arsenal",
    name: "Arsenal",
    short: "ARS",
    league: "Premier League",
    attack: 88,
    defense: 83,
    form: ["W", "W", "D", "W", "L"],
    goalsFor: 2.1,
    goalsAgainst: 0.9,
    color: "bg-red-600"
  },
  {
    id: "man-city",
    name: "Manchester City",
    short: "MCI",
    league: "Premier League",
    attack: 92,
    defense: 86,
    form: ["W", "D", "W", "W", "W"],
    goalsFor: 2.4,
    goalsAgainst: 0.8,
    color: "bg-sky-500"
  },
  {
    id: "liverpool",
    name: "Liverpool",
    short: "LIV",
    league: "Premier League",
    attack: 90,
    defense: 80,
    form: ["D", "W", "W", "L", "W"],
    goalsFor: 2.2,
    goalsAgainst: 1.1,
    color: "bg-red-700"
  },
  {
    id: "chelsea",
    name: "Chelsea",
    short: "CHE",
    league: "Premier League",
    attack: 79,
    defense: 75,
    form: ["W", "L", "D", "W", "D"],
    goalsFor: 1.7,
    goalsAgainst: 1.3,
    color: "bg-blue-600"
  },
  {
    id: "real-madrid",
    name: "Real Madrid",
    short: "RMA",
    league: "La Liga",
    attack: 91,
    defense: 85,
    form: ["W", "W", "W", "D", "W"],
    goalsFor: 2.3,
    goalsAgainst: 0.7,
    color: "bg-stone-800"
  },
  {
    id: "barcelona",
    name: "Barcelona",
    short: "BAR",
    league: "La Liga",
    attack: 87,
    defense: 78,
    form: ["W", "L", "W", "D", "W"],
    goalsFor: 2.0,
    goalsAgainst: 1.2,
    color: "bg-indigo-700"
  },
  {
    id: "bayern",
    name: "Bayern Munich",
    short: "BAY",
    league: "Bundesliga",
    attack: 91,
    defense: 79,
    form: ["W", "W", "L", "W", "D"],
    goalsFor: 2.5,
    goalsAgainst: 1.1,
    color: "bg-rose-600"
  },
  {
    id: "psg",
    name: "Paris Saint-Germain",
    short: "PSG",
    league: "Ligue 1",
    attack: 86,
    defense: 77,
    form: ["D", "W", "W", "W", "L"],
    goalsFor: 2.1,
    goalsAgainst: 1.0,
    color: "bg-teal-700"
  }
];

const savedKey = "match-outcome-predictions";

function formScore(form) {
  return form.reduce((total, result) => {
    if (result === "W") return total + 3;
    if (result === "D") return total + 1;
    return total;
  }, 0);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function softmax(values) {
  const max = Math.max(...values);
  const exps = values.map((value) => Math.exp(value - max));
  const sum = exps.reduce((total, value) => total + value, 0);
  return exps.map((value) => value / sum);
}

function predictMatch(home, away) {
  const homeStrength =
    home.attack * 0.44 +
    home.defense * 0.28 +
    formScore(home.form) * 2.4 +
    home.goalsFor * 5 -
    home.goalsAgainst * 3 +
    4;
  const awayStrength =
    away.attack * 0.44 +
    away.defense * 0.28 +
    formScore(away.form) * 2.4 +
    away.goalsFor * 5 -
    away.goalsAgainst * 3;
  const gap = homeStrength - awayStrength;
  const drawLean = 2.2 - Math.abs(gap) / 10;
  const [homeProb, drawProb, awayProb] = softmax([gap / 8, drawLean, -gap / 8]).map((value) =>
    Math.round(value * 100)
  );
  const total = homeProb + drawProb + awayProb;
  const normalizedHome = homeProb + (100 - total);
  const expectedHome = clamp(
    home.goalsFor * 0.64 + away.goalsAgainst * 0.52 + gap / 42 + 0.25,
    0.2,
    4.4
  );
  const expectedAway = clamp(away.goalsFor * 0.62 + home.goalsAgainst * 0.5 - gap / 48, 0.1, 4.1);

  return {
    score: `${Math.round(expectedHome)} - ${Math.round(expectedAway)}`,
    probabilities: {
      home: normalizedHome,
      draw: drawProb,
      away: awayProb
    },
    confidence: clamp(Math.round(58 + Math.abs(gap) * 1.8), 58, 88),
    edge:
      Math.abs(gap) < 4
        ? "Very tight fixture"
        : gap > 0
          ? `${home.short} control advantage`
          : `${away.short} away threat`
  };
}

function TeamBadge({ team, large = false }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${team.color} grid place-items-center rounded-md text-white shadow-sm ${
          large ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm"
        }`}
      >
        <Shield className={large ? "h-6 w-6" : "h-5 w-5"} aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className={`${large ? "text-xl" : "text-sm"} truncate font-semibold text-slate-950`}>
          {team.name}
        </p>
        <p className="truncate text-xs font-medium text-slate-500">{team.league}</p>
      </div>
    </div>
  );
}

function TeamSelect({ label, value, onChange, exclude }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <div className="relative">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full appearance-none rounded-md border border-slate-200 bg-white px-4 pr-10 text-sm font-semibold text-slate-950 shadow-sm outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
        >
          {teams.map((team) => (
            <option key={team.id} value={team.id} disabled={team.id === exclude}>
              {team.name}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      </div>
    </label>
  );
}

function ProbabilityBar({ label, value, tone }) {
  const colors = {
    home: "bg-emerald-600",
    draw: "bg-amber-500",
    away: "bg-cyan-700"
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="font-bold text-slate-950">{value}%</span>
      </div>
      <div className="probability-track h-3 overflow-hidden rounded-full">
        <div className={`${colors[tone]} h-full rounded-full transition-all`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function FormStrip({ team }) {
  const style = {
    W: "bg-emerald-100 text-emerald-700",
    D: "bg-amber-100 text-amber-700",
    L: "bg-rose-100 text-rose-700"
  };

  return (
    <div className="rounded-md border border-slate-200 bg-white p-4">
      <TeamBadge team={team} />
      <div className="mt-4 flex items-center gap-2">
        {team.form.map((result, index) => (
          <span
            key={`${team.id}-${index}`}
            className={`${style[result]} grid h-9 w-9 place-items-center rounded-md text-sm font-black`}
          >
            {result}
          </span>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Goals For</p>
          <p className="mt-1 font-semibold text-slate-950">{team.goalsFor.toFixed(1)}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Against</p>
          <p className="mt-1 font-semibold text-slate-950">{team.goalsAgainst.toFixed(1)}</p>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [homeId, setHomeId] = useState("arsenal");
  const [awayId, setAwayId] = useState("man-city");
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const existing = window.localStorage.getItem(savedKey);
    if (existing) setHistory(JSON.parse(existing));
  }, []);

  useEffect(() => {
    window.localStorage.setItem(savedKey, JSON.stringify(history));
  }, [history]);

  const homeTeam = teams.find((team) => team.id === homeId);
  const awayTeam = teams.find((team) => team.id === awayId);
  const prediction = useMemo(() => predictMatch(homeTeam, awayTeam), [homeTeam, awayTeam]);

  function updateHome(nextId) {
    setHomeId(nextId);
    if (nextId === awayId) {
      setAwayId(teams.find((team) => team.id !== nextId).id);
    }
  }

  function updateAway(nextId) {
    setAwayId(nextId);
    if (nextId === homeId) {
      setHomeId(teams.find((team) => team.id !== nextId).id);
    }
  }

  function savePrediction() {
    const record = {
      id: `${Date.now()}-${homeId}-${awayId}`,
      home: homeTeam.short,
      away: awayTeam.short,
      homeName: homeTeam.name,
      awayName: awayTeam.name,
      score: prediction.score,
      winner:
        prediction.probabilities.home === Math.max(...Object.values(prediction.probabilities))
          ? homeTeam.short
          : prediction.probabilities.away === Math.max(...Object.values(prediction.probabilities))
            ? awayTeam.short
            : "DRAW"
    };
    setHistory((current) => [record, ...current.filter((item) => item.id !== record.id)].slice(0, 6));
  }

  function clearHistory() {
    setHistory([]);
  }

  return (
    <main className="min-h-screen px-4 py-5 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <header className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white/80 px-5 py-4 shadow-sm backdrop-blur md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-md bg-emerald-700 text-white">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-950 sm:text-2xl">Match Outcome Predictor</h1>
              <p className="text-sm font-medium text-slate-500">Rule-based MVP ready for API-backed stats</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-slate-100 px-4 py-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Teams</p>
              <p className="text-lg font-black">{teams.length}</p>
            </div>
            <div className="rounded-md bg-slate-100 px-4 py-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Model</p>
              <p className="text-lg font-black">MVP</p>
            </div>
            <div className="rounded-md bg-slate-100 px-4 py-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Saved</p>
              <p className="text-lg font-black">{history.length}</p>
            </div>
          </div>
        </header>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-md border border-slate-200 bg-white p-5 shadow-panel">
            <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
              <TeamSelect label="Home Team" value={homeId} onChange={updateHome} exclude={awayId} />
              <div className="hidden h-12 w-12 place-items-center rounded-md bg-slate-100 text-slate-500 md:grid">
                <Swords className="h-5 w-5" aria-hidden="true" />
              </div>
              <TeamSelect label="Away Team" value={awayId} onChange={updateAway} exclude={homeId} />
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-md bg-slate-950 p-5 text-white">
                <div className="flex items-center justify-between gap-4">
                  <TeamBadge team={homeTeam} large />
                  <span className="text-sm font-black text-slate-400">HOME</span>
                </div>
              </div>
              <div className="rounded-md bg-white p-5 ring-1 ring-slate-200">
                <div className="flex items-center justify-between gap-4">
                  <TeamBadge team={awayTeam} large />
                  <span className="text-sm font-black text-slate-400">AWAY</span>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-md border border-slate-200 bg-[#fbfcf8] p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Predicted Score</p>
                  <p className="mt-2 text-6xl font-black leading-none text-slate-950 sm:text-7xl">
                    {prediction.score}
                  </p>
                </div>
                <div className="rounded-md bg-white p-4 ring-1 ring-slate-200">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                    <Activity className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    Confidence
                  </div>
                  <p className="mt-1 text-3xl font-black text-slate-950">{prediction.confidence}%</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">{prediction.edge}</p>
                </div>
              </div>
              <button
                onClick={savePrediction}
                className="mt-5 inline-flex h-11 items-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-200"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Save Prediction
              </button>
            </div>
          </div>

          <aside className="rounded-md border border-slate-200 bg-white p-5 shadow-panel">
            <div className="mb-5 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-cyan-700" aria-hidden="true" />
              <h2 className="text-lg font-black">Win / Draw / Loss</h2>
            </div>
            <div className="space-y-5">
              <ProbabilityBar label={`${homeTeam.short} Win`} value={prediction.probabilities.home} tone="home" />
              <ProbabilityBar label="Draw" value={prediction.probabilities.draw} tone="draw" />
              <ProbabilityBar label={`${awayTeam.short} Win`} value={prediction.probabilities.away} tone="away" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <FormStrip team={homeTeam} />
              <FormStrip team={awayTeam} />
            </div>
          </aside>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-slate-600" aria-hidden="true" />
              <h2 className="text-lg font-black">Previous Predictions</h2>
            </div>
            <button
              onClick={clearHistory}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-bold text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear
            </button>
          </div>
          {history.length === 0 ? (
            <div className="rounded-md bg-slate-100 px-4 py-6 text-center text-sm font-semibold text-slate-500">
              No saved predictions yet.
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {history.map((item) => (
                <article key={item.id} className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-black text-slate-950">
                      {item.homeName} vs {item.awayName}
                    </p>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-black text-slate-600">
                      {item.winner}
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-black">{item.score}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
