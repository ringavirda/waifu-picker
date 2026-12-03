import mined from "../../data/birthdays.json" with { type: "json" };
import manual from "../../data/birthdays.manual.json" with { type: "json" };
import type { Agent } from "../agents/zzz.js";

/** A day of the year without a year. */
export interface Birthday {
  /** 1 for January to 12 for December. */
  month: number;
  /** Day of the month, from 1. */
  day: number;
}

/** The agent whose birthday comes next, and how far off it is. */
export interface NextBirthday {
  agent: Agent;
  birthday: Birthday;
  /** Whole calendar days from today, 0 when the birthday is today. */
  days: number;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAY_MS = 24 * 60 * 60 * 1000;

const birthdays: Record<string, string> = { ...mined, ...manual };

/**
 * Birthday of an agent, from the datamined table with the hand-kept one over it.
 * @param id agent id, e.g. `1011`
 * @returns the birthday, undefined when neither table has the id
 */
export const birthdayOf = (id: string): Birthday | undefined => {
  const text = birthdays[id];
  if (!text) return undefined;
  const [month, day] = text.split("-").map(Number);
  return { month, day };
};

/**
 * Writes a birthday in English.
 * @param birthday the day
 * @returns e.g. `February 20`
 */
export const formatBirthday = ({ month, day }: Birthday): string =>
  `${MONTHS[month - 1]} ${day}`;

/**
 * Finds the agent whose birthday is today or, failing that, comes soonest after it,
 * wrapping from December 31 to January 1. Of agents sharing that day, the one with the
 * lowest numeric id wins. Agents without a birthday are skipped.
 * @param agents the agents to look through
 * @param today any time on the day to count from; only its local calendar date is read
 * @returns the agent and the days until its birthday, null when no agent has a birthday
 */
export const nextBirthday = (
  agents: readonly Agent[],
  today: Date,
): NextBirthday | null => {
  const year = today.getFullYear();
  const start = new Date(year, today.getMonth(), today.getDate());
  let best: NextBirthday | null = null;
  for (const agent of agents) {
    const birthday = agent.birthday;
    if (!birthday) continue;
    let date = new Date(year, birthday.month - 1, birthday.day);
    if (date < start)
      date = new Date(year + 1, birthday.month - 1, birthday.day);
    const days = Math.round((date.getTime() - start.getTime()) / DAY_MS);
    if (
      !best ||
      days < best.days ||
      (days === best.days && Number(agent.id) < Number(best.agent.id))
    ) {
      best = { agent, birthday, days };
    }
  }
  return best;
};
