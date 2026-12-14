const mysqlDateTimePattern = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?$/;

export function requireUtcMysqlDateTime(value: string): string {
  const match = mysqlDateTimePattern.exec(value);
  if (!match) {
    throw new Error("MySQL timestamps must be UTC DATETIME text without an offset and with at most six fractional digits.");
  }

  const [, yearText, monthText, dayText, hourText, minuteText, secondText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const daysInMonth = month >= 1 && month <= 12
    ? new Date(Date.UTC(year, month, 0)).getUTCDate()
    : 0;

  if (
    year < 1000
    || day < 1
    || day > daysInMonth
    || hour > 23
    || minute > 59
    || second > 59
  ) {
    throw new Error("MySQL timestamp is not a valid UTC DATETIME value.");
  }

  return value;
}

export function formatUtcMysqlDateTimeIso(value: string): string {
  return `${requireUtcMysqlDateTime(value).replace(" ", "T")}Z`;
}
