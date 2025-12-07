import { useEffect, useState, useMemo } from 'react';

const MONTHS_SHORT = [
  'JAN','FEB','MAR','APR','MAY','JUN',
  'JUL','AUG','SEP','OCT','NOV','DEC',
];

const formatTimeOfDay = (date: Date) => {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${period}`;
};

const _formatTimeAgoWithNow = (
  dateInput: string | number | Date,
  now: Date,
) => {
  const date = new Date(dateInput);

  const diffMs = Math.max(0, now.getTime() - date.getTime());

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds} second${seconds > 1 ? 's' : ''} ago`;
  if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;

  const months = Math.floor(days / 30);
  if (months < 12) {
    return `${months} month${months > 1 ? 's' : ''} ago`;
  }

  const years = Math.floor(months / 12);
  return `${years} year${years > 1 ? 's' : ''} ago`;
};


export const formatTimeAgo = (dateInput: string | number | Date) => {
  return _formatTimeAgoWithNow(dateInput, new Date());
};

export const formatReadableDateTime = (dateInput: string | number | Date) => {
  const date = new Date(dateInput);
  const now = new Date();

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  const timePart = formatTimeOfDay(date);

  if (sameDay) return `Today at ${timePart}`;
  if (isYesterday) return `Yesterday at ${timePart}`;

  const day = date.getDate();
  const month = MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year} ${timePart}`;
};

export const useTimeAgo = (dateInput: string | number | Date) => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 5_000); // 10 seconds

    return () => clearInterval(interval);
  }, []);

  return useMemo(
    () => _formatTimeAgoWithNow(dateInput, now),
    [dateInput, now],
  );
};
