import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TimerService, LogEntry } from './timer.service';
import { Observable, combineLatest, map } from 'rxjs';
// ringColor$ removed — ring color is now driven by CSS variables + ring-hi/mid/lo classes

export const CIRCUMFERENCE = 2 * Math.PI * 96; // 603.19

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
})
export class App implements OnInit, OnDestroy {
  setHours = 0;
  setMinutes = 0;
  setError = '';
  confirmClear = false;

  readonly circumference = CIRCUMFERENCE;

  remaining$!: Observable<number>;
  total$!: Observable<number>;
  isRunning$!: Observable<boolean>;
  log$!: Observable<LogEntry[]>;
  ringOffset$!: Observable<number>;
  progress$!: Observable<number>;

  isDark = true;

  constructor(public timer: TimerService) {}

  ngOnInit(): void {
    this.applyTheme(localStorage.getItem('study_timer_theme') ?? 'dark');
    this.timer.init();
    this.remaining$ = this.timer.remaining$;
    this.total$     = this.timer.total$;
    this.isRunning$ = this.timer.isRunning$;
    this.log$       = this.timer.log$;

    this.progress$ = combineLatest([this.remaining$, this.total$]).pipe(
      map(([r, t]) => (t > 0 ? r / t : 1))
    );

    this.ringOffset$ = this.progress$.pipe(
      map(p => CIRCUMFERENCE * (1 - p))
    );
  }

  ngOnDestroy(): void {
    this.timer.destroy();
  }

  onToggle(): void {
    this.timer.isRunning ? this.timer.pause() : this.timer.resume();
  }

  onReset(): void {
    this.timer.reset();
  }

  onSet(): void {
    const h = Number(this.setHours) || 0;
    const m = Number(this.setMinutes) || 0;
    if (h === 0 && m === 0) { this.setError = 'Enter a duration first'; return; }
    if (m < 0 || m > 59 || h < 0) { this.setError = 'Minutes must be 0–59'; return; }
    this.setError = '';
    this.timer.setAndStart(h, m);
    this.setHours = 0;
    this.setMinutes = 0;
  }

  hasTimer(): boolean {
    return this.timer.totalSeconds > 0;
  }

  onClearToday(): void {
    if (!this.confirmClear) { this.confirmClear = true; return; }
    this.timer.clearToday();
    this.confirmClear = false;
  }

  cancelClear(): void { this.confirmClear = false; }

  toggleTheme(): void {
    this.applyTheme(this.isDark ? 'light' : 'dark');
    localStorage.setItem('study_timer_theme', this.isDark ? 'dark' : 'light');
  }

  private applyTheme(theme: string): void {
    this.isDark = theme !== 'light';
    document.documentElement.setAttribute('data-theme', this.isDark ? 'dark' : 'light');
  }

  today(): string {
    return new Date().toLocaleDateString('en-CA');
  }
}
