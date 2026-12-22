import { Component, inject, DestroyRef } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import {
  BehaviorSubject,
  Subject,
  Observable,
  timer,
  map,
  tap,
  filter,
  switchMap,
  mergeMap,
  concatMap,
  exhaustMap,
  debounceTime,
  distinctUntilChanged,
  takeUntil,
  finalize,
  catchError,
  of,
  combineLatest,
  forkJoin,
  retry,
  shareReplay,
  ReplaySubject,
} from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type Operator = 'switchMap' | 'mergeMap' | 'concatMap' | 'exhaustMap';

@Component({
  selector: 'app-rxjs-lab',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './rxjs-lab.component.html',
})
export class RxjsLabComponent {
  private destroyRef = inject(DestroyRef);
  private requests = new Subject<number>();
  private selectedOperator = new BehaviorSubject<Operator>('switchMap');
  private stop = new Subject<void>();
  private counter = 0;

  operator: Operator = 'switchMap';
  operators: Operator[] = ['switchMap', 'mergeMap', 'concatMap', 'exhaustMap'];
  logs: string[] = [];
  private emitted = new Subject<number>();
  private state = new BehaviorSubject<number>(0);
  private history = new ReplaySubject<number>(2);
  subjectLog = 'Subscribe first to see future emissions.';
  behaviorLog = 'Subscribe late to get the latest value.';
  replayLog = 'Subscribe late to get the last 2 values.';
  private batchCancel = new Subject<void>();
  readonly combined$ = combineLatest([this.state, this.selectedOperator]).pipe(
    map(
      ([count, op]) => 'Current value: ' + count + '; current operator: ' + op,
    ),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  constructor() {
    // An outer switchMap replaces the operator pipeline when the selection changes.
    this.selectedOperator
      .pipe(
        switchMap((operator) => this.buildPipeline(operator)),
        takeUntilDestroyed(),
      )
      .subscribe((value) => this.addLog('Received request ' + value));

    this.emitted
      .pipe(
        filter((value) => value % 2 === 0),
        map((value) => value * 10),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((value) =>
        this.addLog('filter/map/debounce/distinct: ' + value),
      );
  }

  private buildPipeline(operator: Operator): Observable<number> {
    const work = (id: number) =>
      timer(1200).pipe(
        tap(() => this.addLog('Completed request ' + id)),
        map(() => id),
        finalize(() => this.addLog('Finalized request ' + id)),
      );
    let stream: Observable<number>;
    switch (operator) {
      case 'switchMap':
        stream = this.requests.pipe(switchMap(work));
        break;
      case 'mergeMap':
        stream = this.requests.pipe(mergeMap(work));
        break;
      case 'concatMap':
        stream = this.requests.pipe(concatMap(work));
        break;
      case 'exhaustMap':
        stream = this.requests.pipe(exhaustMap(work));
        break;
    }
    // Cancel this operator's running inner work, then re-arm for the next run.
    return stream.pipe(takeUntil(this.stop));
  }

  choose(value: Operator): void {
    this.operator = value;
    this.selectedOperator.next(value);
  }
  send(): void {
    const id = ++this.counter;
    this.addLog('Triggered request ' + id);
    this.requests.next(id);
  }
  burst(): void {
    this.send();
    this.send();
    this.send();
  }
  cancel(): void {
    this.stop.next();
    this.selectedOperator.next(this.operator);
    this.addLog('Cancelled pending requests');
  }

  emit(): void {
    const value = this.state.value + 1;
    this.state.next(value);
    this.emitted.next(value);
    this.history.next(value);
    this.addLog('Emitted ' + value);
  }
  subscribeLate(): void {
    // Unsubscribe when resetSubscribers() runs or the component is destroyed.
    this.emitted
      .pipe(takeUntilDestroyed(this.destroyRef), takeUntil(this.batchCancel))
      .subscribe((v) => (this.subjectLog = String(v)));
    this.state
      .pipe(takeUntilDestroyed(this.destroyRef), takeUntil(this.batchCancel))
      .subscribe((v) => (this.behaviorLog = String(v)));
    const received: number[] = [];
    this.history
      .pipe(takeUntilDestroyed(this.destroyRef), takeUntil(this.batchCancel))
      .subscribe((v) => {
        received.push(v);
        this.replayLog = received.slice(-2).join(', ');
      });
  }

  runForkJoin(): void {
    forkJoin([
      timer(500).pipe(map(() => 'A')),
      timer(1000).pipe(map(() => 'B')),
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((results) => this.addLog('forkJoin: ' + results.join(', ')));
  }

  runRetry(): void {
    let tries = 0;
    const simulated$ = new Observable<string>((subscriber) => {
      tries++;
      this.addLog('Attempt ' + tries);
      if (tries < 3) subscriber.error(new Error('Simulated failure'));
      else {
        subscriber.next('Succeeded');
        subscriber.complete();
      }
    });
    simulated$
      .pipe(
        retry(2),
        catchError(() => of('Fallback')),
        finalize(() => this.addLog('retry finalized')),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => this.addLog(result));
  }

  clearLogs(): void {
    this.logs = [];
  }
  resetSubscribers(): void {
    this.batchCancel.next();
    this.subjectLog = 'No late subscriber';
    this.behaviorLog = 'No late subscriber';
    this.replayLog = 'No late subscriber';
  }
  private addLog(value: string): void {
    this.logs = [...this.logs.slice(-49), value];
  }
}
