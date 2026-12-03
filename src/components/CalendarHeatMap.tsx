import "./CalendarHeatMap.css";
import { Calendar, Day, Filter } from "../model/index.ts";

const MONTH_FORMATTER = new Intl.DateTimeFormat(undefined, { month: "short" });
const JANUARY_FORMATTER = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
});

export interface CalendarHeatMapProps {
  calendar: Calendar;
  filter?: Filter;
  highlight?: string | null;
  loading?: boolean;
  clickUrl?: string;
  selectedDays?: Set<Day>;
  onDayClick?: (day: Day, event: React.MouseEvent) => void;
  onDayMouseDown?: (day: Day, event: React.MouseEvent) => void;
  onDayMouseEnter?: (day: Day, event: React.MouseEvent) => void;
}

/**
 * Renders the contribution calendar as a grid of colored cells.
 *
 * Supports optional filtering, highlighting, day selection, and click
 * navigation.
 */
export function CalendarHeatMap({
  calendar,
  filter = new Filter(),
  highlight = null,
  loading = false,
  clickUrl,
  selectedDays = new Set(),
  onDayClick,
  onDayMouseDown,
  onDayMouseEnter,
}: CalendarHeatMapProps) {
  const dayMax = calendar.maxContributions();

  const handleClick = clickUrl
    ? () => {
        location.href = clickUrl;
      }
    : undefined;

  return (
    <div
      className={`calendar-heat-map ${loading ? "loading" : ""}`}
      onClick={handleClick}
      style={clickUrl ? { cursor: "pointer" } : undefined}
    >
      <div className="weeks" dir="rtl">
        {[...calendar.weeks()].reverse().map((week) => {
          const saturday = week.at(-1)!.date;
          const month = saturday.getMonth();
          return (
            <div
              key={`week ${week[0].date.toString()}`}
              className={`week ${saturday.getDate() <= 7 ? "first" : ""}`}
            >
              <div className={`month ${month === 0 ? "january" : ""}`}>
                {(month === 0 ? JANUARY_FORMATTER : MONTH_FORMATTER).format(
                  saturday,
                )}
              </div>
              {week.map((day) => (
                <GraphDay
                  key={day.date.toString()}
                  day={day}
                  filter={filter}
                  max={dayMax}
                  highlight={highlight}
                  selected={selectedDays.has(day)}
                  onClick={onDayClick}
                  onMouseDown={onDayMouseDown}
                  onMouseEnter={onDayMouseEnter}
                />
              ))}
            </div>
          );
        })}
      </div>
      {!calendar.hasData() &&
        (loading ? (
          <div className="message">Loading…</div>
        ) : (
          <div className="message">No contributions data</div>
        ))}
    </div>
  );
}

export interface GraphDayProps {
  day: Day;
  filter: Filter;
  max: number;
  highlight?: string | null;
  selected?: boolean;
  onClick?: (day: Day, event: React.MouseEvent) => void;
  onMouseDown?: (day: Day, event: React.MouseEvent) => void;
  onMouseEnter?: (day: Day, event: React.MouseEvent) => void;
}

/**
 * Renders a single day cell in the calendar heat map.
 *
 * The cell is subdivided by repository contributions, with hue indicating
 * repository. The entire cell should be perceptually the same lightness, which
 * represents the total number of contributions that day.
 *
 * Can be selected via click.
 */
export function GraphDay({
  day,
  filter,
  max,
  highlight,
  selected = false,
  onClick,
  onMouseDown,
  onMouseEnter,
}: GraphDayProps) {
  if (day.contributionCount === null) {
    // Day wasn't in calendar summary data. The day might have specific
    // contributions, but that’s generally an error — on Sunday morning GitHub
    // returns an extra week of specific contributions.
    return <div></div>;
  }

  const className: string[] = [];
  if (highlight && day.hasRepo(highlight)) {
    className.push("highlight");
  }
  if (selected) {
    className.push("selected");
  }

  const count = day.filteredCount(filter);
  let lightness = 100;
  if (count) {
    // If count > max, then log(count)/log(max) returns NaN. Avoid that just in
    // case we calculated the max incorrectly.
    lightness =
      36 * Math.max(1 - Math.log(count) / Math.log(max), 0) ** 0.6 + 60;
    if (count > max) {
      console.warn(`${day.date.toString()}: count (${count}) > max (${max})`);
    }
  }

  const subdivisions = day.filteredRepos(filter).map((repoDay) => ({
    key: repoDay.url(),
    style: {
      flex: repoDay.count(),
      background: repoDay.repository.color(lightness, 0.1),
    },
  }));

  const unknownCount = day.unknownCount();
  if (unknownCount > 0) {
    // This ignores the filter.
    className.push("unknown");
  } else if (subdivisions.length == 0) {
    className.push("empty");
  }

  function handleClick(event: React.MouseEvent) {
    if (onClick) {
      event.stopPropagation();
      onClick(day, event);
    }
  }

  function handleMouseDown(event: React.MouseEvent) {
    if (onMouseDown) {
      event.stopPropagation();
      event.preventDefault();
      onMouseDown(day, event);
    }
  }

  function handleMouseEnter(event: React.MouseEvent) {
    if (onMouseEnter) {
      event.stopPropagation();
      onMouseEnter(day, event);
    }
  }

  return (
    <div
      className={className.join(" ")}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onMouseEnter={handleMouseEnter}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <ol>
        {subdivisions.map(({ key, style }) => (
          <li key={key} style={style} />
        ))}
      </ol>
    </div>
  );
}
