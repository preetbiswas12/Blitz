import { describe, expect, test } from "bun:test"
import { activityCalendar } from "../src/util/activity-calendar"

const input = {
  from: new Date(2026, 0, 1).getTime(),
  to: new Date(2026, 0, 8).getTime(),
  maxWeeks: 53,
  activity: [
    { date: "2026-01-01", steps: 1 },
    { date: "2026-01-02", steps: 50 },
  ],
}

describe("activity calendar", () => {
  test("aligns Monday-first weeks and excludes cells outside the end-exclusive range", () => {
    const calendar = activityCalendar(input)
    expect(calendar.clipped).toBe(false)
    expect(calendar.weeks).toHaveLength(2)
    expect(calendar.weeks[0][0]).toEqual({ date: "2025-12-29", steps: 0, level: -1 })
    expect(calendar.weeks[0][3]).toEqual({ date: "2026-01-01", steps: 1, level: 2 })
    expect(calendar.weeks[0][4]).toEqual({ date: "2026-01-02", steps: 50, level: 4 })
    expect(calendar.weeks[1][2]).toEqual({ date: "2026-01-07", steps: 0, level: 0 })
    expect(calendar.weeks[1][3].level).toBe(-1)
    expect(calendar.months).toEqual([{ week: 0, label: "Jan", span: 2 }])
  })

  test("clips to the latest weeks and keeps empty days distinct from out-of-range cells", () => {
    const calendar = activityCalendar({ ...input, activity: [], maxWeeks: 1 })
    expect(calendar.clipped).toBe(true)
    expect(calendar.weeks).toHaveLength(1)
    expect(calendar.weeks[0][0]).toEqual({ date: "2026-01-05", steps: 0, level: 0 })
    expect(calendar.weeks[0][3].level).toBe(-1)
  })

  test("caps long histories at 53 weeks", () => {
    const calendar = activityCalendar({ ...input, from: new Date(2020, 0, 1).getTime(), maxWeeks: 200 })
    expect(calendar.clipped).toBe(true)
    expect(calendar.weeks).toHaveLength(53)
    expect(calendar.weeks.at(-1)?.[2].date).toBe("2026-01-07")
    expect(calendar.months.reduce((sum, month) => sum + month.span, 0)).toBe(53)
  })
})
