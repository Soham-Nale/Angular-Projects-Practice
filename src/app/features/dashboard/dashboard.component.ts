import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
    ngOnInit(): void {
      console.log('Dashboard initialized');
  }

  ngOnDestroy(): void {
      console.log('Dashboard destroyed');
  }
}
