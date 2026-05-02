import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface LogEntry {
  date: string;
  duration: number; // seconds
}

interface TimerState {
  totalSeconds: number;       // countdown target
  remainingAtStart: number;   // remaining when last started or paused
  isRunning: boolean;
  startTime: number | null;   // Date.now() when last started
  date: string;
}

const STATE_KEY = 'study_timer_state';
const LOG_KEY   = 'study_timer_log';

@Injectable({ providedIn: 'root' })
export class TimerService {
  private state: TimerState = {
    totalSeconds: 0,
    remainingAtStart: 0,
    isRunning: false,
    startTime: null,
    date: this.today(),
  };

  readonly remaining$ = new BehaviorSubject<number>(0);
  readonly total$     = new BehaviorSubject<number>(0);
  readonly isRunning$ = new BehaviorSubject<boolean>(false);
  readonly log$       = new BehaviorSubject<LogEntry[]>([]);

  private intervalId: ReturnType<typeof setInterval> | null = null;

  init(): void {
    this.loadState();
    this.checkNewDay();
    this.log$.next(this.loadLog());
    if (this.state.isRunning) {
      this.startInterval();
    }
    this.emitAll();
  }

  get isRunning(): boolean { return this.state.isRunning; }
  get totalSeconds(): number { return this.state.totalSeconds; }

  /** Set duration and auto-start the countdown. Logs any in-progress elapsed time first. */
  setAndStart(hours: number, minutes: number): void {
    const total = hours * 3600 + minutes * 60;
    if (total <= 0) return;
    const elapsed = this.elapsedSeconds();
    if (elapsed > 0) this.appendLog(this.state.date, elapsed);
    this.stopInterval();
    this.state = {
      totalSeconds: total,
      remainingAtStart: total,
      isRunning: true,
      startTime: Date.now(),
      date: this.today(),
    };
    this.saveState();
    this.isRunning$.next(true);
    this.startInterval();
    this.emitAll();
  }

  pause(): void {
    if (!this.state.isRunning) return;
    this.state.remainingAtStart = this.currentRemaining();
    this.state.isRunning = false;
    this.state.startTime = null;
    this.saveState();
    this.isRunning$.next(false);
    this.stopInterval();
    this.emitAll();
  }

  resume(): void {
    if (this.state.isRunning || this.state.totalSeconds === 0 || this.state.remainingAtStart <= 0) return;
    this.state.isRunning = true;
    this.state.startTime = Date.now();
    this.saveState();
    this.isRunning$.next(true);
    this.startInterval();
  }

  /** Log elapsed time, then reset remaining back to the total duration. */
  reset(): void {
    const elapsed = this.elapsedSeconds();
    if (elapsed > 0) this.appendLog(this.state.date, elapsed);
    this.stopInterval();
    this.state.remainingAtStart = this.state.totalSeconds;
    this.state.isRunning = false;
    this.state.startTime = null;
    this.saveState();
    this.isRunning$.next(false);
    this.emitAll();
  }

  currentRemaining(): number {
    if (this.state.isRunning && this.state.startTime !== null) {
      const passed = Math.floor((Date.now() - this.state.startTime) / 1000);
      return Math.max(0, this.state.remainingAtStart - passed);
    }
    return this.state.remainingAtStart;
  }

  elapsedSeconds(): number {
    return this.state.totalSeconds - this.currentRemaining();
  }

  formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
  }

  formatDuration(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }

  /** Wipe today's timer state and remove today's log entry. */
  clearToday(): void {
    this.stopInterval();
    this.state = { totalSeconds: 0, remainingAtStart: 0, isRunning: false, startTime: null, date: this.today() };
    this.saveState();
    const entries = this.loadLog().filter(e => e.date !== this.today());
    this.saveLog(entries);
    this.isRunning$.next(false);
    this.emitAll();
  }

  hasTodayData(): boolean {
    const inLog  = this.loadLog().some(e => e.date === this.today());
    const inTimer = this.state.totalSeconds > 0;
    return inLog || inTimer;
  }

  destroy(): void { this.stopInterval(); }

  private today(): string {
    return new Date().toLocaleDateString('en-CA');
  }

  private loadState(): void {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) { try { this.state = JSON.parse(raw); } catch {} }
  }

  private saveState(): void {
    localStorage.setItem(STATE_KEY, JSON.stringify(this.state));
  }

  private loadLog(): LogEntry[] {
    const raw = localStorage.getItem(LOG_KEY);
    if (!raw) return [];
    try { return JSON.parse(raw); } catch { return []; }
  }

  private saveLog(entries: LogEntry[]): void {
    localStorage.setItem(LOG_KEY, JSON.stringify(entries));
    this.log$.next(entries);
  }

  private appendLog(date: string, duration: number): void {
    if (duration <= 0) return;
    const entries = this.loadLog();
    const idx = entries.findIndex(e => e.date === date);
    if (idx >= 0) entries[idx].duration += duration;
    else entries.push({ date, duration });
    entries.sort((a, b) => b.date.localeCompare(a.date));
    this.saveLog(entries);
  }

  private checkNewDay(): void {
    const today = this.today();
    if (this.state.date !== today) {
      const elapsed = this.elapsedSeconds();
      if (elapsed > 0) this.appendLog(this.state.date, elapsed);
      this.state = { totalSeconds: 0, remainingAtStart: 0, isRunning: false, startTime: null, date: today };
      this.saveState();
    }
  }

  private tick(): void {
    const remaining = this.currentRemaining();
    this.remaining$.next(remaining);
    if (remaining <= 0 && this.state.isRunning) {
      // Countdown complete — log full session
      this.appendLog(this.state.date, this.state.totalSeconds);
      this.state.isRunning = false;
      this.state.startTime = null;
      this.state.remainingAtStart = 0;
      this.saveState();
      this.isRunning$.next(false);
      this.stopInterval();
    }
  }

  private startInterval(): void {
    this.stopInterval();
    this.intervalId = setInterval(() => this.tick(), 1000);
  }

  private stopInterval(): void {
    if (this.intervalId !== null) { clearInterval(this.intervalId); this.intervalId = null; }
  }

  private emitAll(): void {
    this.remaining$.next(this.currentRemaining());
    this.total$.next(this.state.totalSeconds);
    this.isRunning$.next(this.state.isRunning);
  }
}
