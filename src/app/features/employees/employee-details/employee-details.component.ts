import { Component, inject } from '@angular/core';
import { AsyncPipe, JsonPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { EmployeeService } from '../../../core/services/employee.service';

@Component({
  selector: 'app-employee-details',
  standalone: true,
  imports: [AsyncPipe, JsonPipe, RouterLink],
  templateUrl: './employee-details.component.html',
})
export class EmployeeDetailsComponent {
  private route = inject(ActivatedRoute);
  private service = inject(EmployeeService);
  // switchMap cancels old detail requests if the route ID changes.
  employee$ = this.route.paramMap.pipe(
    map((params) => Number(params.get('id'))),
    switchMap((id) =>
      this.service.getEmployeeById(id).pipe(catchError(() => of(null))),
    ),
  );
}
